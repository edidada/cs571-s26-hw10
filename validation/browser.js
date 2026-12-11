async (page) => {
  let checks=0;
  const assert=(ok,label)=>{if(!ok)throw new Error(label);checks++;};
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:'node_modules/bootstrap/dist/css/bootstrap.min.css',contentType:'text/css'}));
  await page.route('https://cs571api.cs.wisc.edu/**',async route=>{
    try {
    const req=route.request();
    if(req.url().endsWith('badgerguard.js'))return route.fulfill({contentType:'application/javascript',body:'window.CS571={getBadgerId:()=>"fixture-only"};'});
    assert(req.url().endsWith('/s26/hw10/completions'),'only expected fixture API');
    assert(req.method()==='POST','POST completion');
    assert(req.headers()['x-cs571-id']==='fixture-only','API identity');
    assert(req.headers()['content-type']==='application/json','JSON header');
    const history=req.postDataJSON();requests.push(history);
    assert(history[0].role==='developer','developer prompt first');
    assert(history.every(m=>['developer','user','assistant'].includes(m.role)&&typeof m.content==='string'),'message schema');
    const last=history.at(-1).content;
    if(last==='failure')return route.fulfill({status:500,contentType:'application/json',body:JSON.stringify({msg:'Fixture failure'})});
    if(last==='slow')await page.waitForTimeout(1800);
    const msg=last==='slow'?'Old stale reply':history[0].content.includes('pirate')?'Ahoy matey fixture reply':history[0].content.includes('Garden Guide')?'Garden fixture reply':'Bucky fixture reply';
    try {await route.fulfill({contentType:'application/json',body:JSON.stringify({msg})});}catch { /* Persona switch aborts the old request. */ }
    } catch(error) { errors.push('Fixture route: '+error.message); await route.abort().catch(()=>{}); }
  });
  await page.goto('__ROOT__');
  await page.evaluate(()=>localStorage.clear());await page.reload();
  const input=page.getByRole('textbox'),send=page.getByRole('button',{name:'Send',exact:true});
  async function message(text,reply){await input.fill(text);await send.click();await page.getByText(reply,{exact:true}).last().waitFor();}
  async function persona(name){await page.getByText('Personas',{exact:true}).click();await page.getByRole('button',{name,exact:true}).click();}
  await page.getByText('Hello, my name is Bucky. How can I help you?',{exact:true}).waitFor();checks++;
  await input.fill('   ');await send.click();assert(requests.length===0,'blank send ignored');
  await message('hello','Bucky fixture reply');
  assert(requests[0].length===3&&requests[0][1].role==='assistant'&&requests[0][2].role==='user','welcome and user history sent');
  assert(await page.locator('.developer-message').count()===0,'developer hidden');
  await message('second','Bucky fixture reply');
  assert(requests[1].length===5&&requests[1][3].content==='Bucky fixture reply','complete prior history');
  await page.reload();await page.getByText('second',{exact:true}).waitFor();checks++;
  await persona('Pirate Pete');await page.getByText('Hello, my name is Pete the Pirate. How can I help you?',{exact:true}).waitFor();
  assert(await page.getByText('second',{exact:true}).count()===0,'switch clears previous history');
  await message('sail','Ahoy matey fixture reply');
  assert(requests.at(-1)[0].content.includes('pirate')&&requests.at(-1).length===3,'pirate developer prompt and fresh context');
  await page.reload();await page.getByText('Ahoy matey fixture reply',{exact:true}).waitFor();
  assert((await page.evaluate(()=>JSON.parse(localStorage.getItem('badgerchatgpt.session')))).personaName==='Pirate Pete','persona persisted');
  await persona('Garden Guide');await page.getByText('Hello! I am Garden Guide. What would you like to grow or learn today?',{exact:true}).waitFor();
  await message('plants','Garden fixture reply');
  assert(requests.at(-1)[0].content.includes('Garden Guide'),'added persona prompt');
  await page.screenshot({path:'output/playwright/garden.png',fullPage:true});
  await page.getByText('New Chat',{exact:true}).click();
  assert(await page.getByText('Garden fixture reply',{exact:true}).count()===0,'new chat clears history');
  await page.reload();await page.getByText('Hello! I am Garden Guide. What would you like to grow or learn today?',{exact:true}).waitFor();
  assert((await page.evaluate(()=>JSON.parse(localStorage.getItem('badgerchatgpt.session')))).messages.length===1,'new chat reset persists');
  await input.fill('slow');await send.click();
  await page.waitForFunction(()=>document.querySelector('button[type="submit"]').disabled);
  assert(await send.isDisabled(),'pending send disabled');
  await persona('Bucky');await page.getByText('Hello, my name is Bucky. How can I help you?',{exact:true}).waitFor();
  await page.waitForTimeout(2200);
  assert(await page.getByText('Old stale reply',{exact:true}).count()===0,'aborted reply cannot pollute new persona');
  assert((await page.evaluate(()=>JSON.parse(localStorage.getItem('badgerchatgpt.session')))).messages.length===1,'aborted reply cannot pollute storage');
  await message('failure','Fixture failure');assert(await send.isEnabled(),'failure unlocks input');
  await page.screenshot({path:'output/playwright/error.png',fullPage:true});
  await page.evaluate(()=>localStorage.setItem('badgerchatgpt.session','{malformed'));await page.reload();
  await page.getByText('Hello, my name is Bucky. How can I help you?',{exact:true}).waitFor();checks++;
  await page.setViewportSize({width:375,height:812});await message('mobile','Bucky fixture reply');
  await page.screenshot({path:'output/playwright/mobile.png',fullPage:true});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile no horizontal overflow');
  assert(errors.length===0,'no runtime errors: '+errors.join(';'));
  const result={marker:'HW10_BROWSER_CHECKS_PASSED',checks,requests:requests.length,real_api:'NOT VERIFIED',gradescope:'NOT SUBMITTED'};
  await page.evaluate(result=>{window.__hw10=result;},result);
  return result;
}
