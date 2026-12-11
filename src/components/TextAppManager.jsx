import { useEffect, useState } from "react";
import TextApp from "./TextApp";

import { Container, Dropdown, Nav, NavItem, NavLink } from "react-bootstrap";

export default function TextAppManager() {

    const PERSONAS = [
        {
            name: "Bucky",
            prompt: "You are a helpful assistant named Bucky after the UW-Madison Mascot. Your goal is to help the user with whatever queries they have.",
            initialMessage: "Hello, my name is Bucky. How can I help you?"
        },
        {
            name: "Pirate Pete",
            prompt: "You are a helpful pirate assisting your mateys with their questions. Respond like a pirate would. Your goal is to help the user with whatever queries they have. Always include *at least* 1 of the following words in your response: 'ahoy', 'matey', 'arr', 'captain', 'ye', 'me hearty'.",
            initialMessage: "Hello, my name is Pete the Pirate. How can I help you?"
        },
        {
            name: "Garden Guide",
            prompt: "You are Garden Guide, a patient gardening assistant. Explain plant care in clear steps and ask about light and climate when relevant. Be helpful with other questions too.",
            initialMessage: "Hello! I am Garden Guide. What would you like to grow or learn today?"
        }
    ];

    function fresh(persona) {
        return { personaName: persona.name, messages: [{ role: "assistant", content: persona.initialMessage }] };
    }
    const [conversation, setConversation] = useState(() => {
        try {
            const saved = JSON.parse(localStorage.getItem('badgerchatgpt.session'));
            if (saved && PERSONAS.some(p => p.name === saved.personaName) && Array.isArray(saved.messages)
                && saved.messages.length && saved.messages.every(m => ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')) return saved;
        } catch { /* Invalid or unavailable storage starts a fresh conversation. */ }
        return fresh(PERSONAS[0]);
    });
    const [revision, setRevision] = useState(0);
    const [storageError, setStorageError] = useState('');
    const personaName = conversation.personaName;
    const persona = PERSONAS.find(p => p.name === personaName);
    useEffect(() => {
        try {
            localStorage.setItem('badgerchatgpt.session', JSON.stringify(conversation));
            setStorageError('');
        } catch { setStorageError('Your browser could not save this conversation.'); }
    }, [conversation]);

    function reset(selectedPersona) {
        const selected = PERSONAS.find(p => p.name === selectedPersona);
        if (!selected) return;
        setConversation(fresh(selected));
        setRevision(value => value + 1);
    }
    function handleNewChat() { reset(personaName); }
    function handleSwitchPersona(selectedPersona) { reset(selectedPersona); }

    return <Container style={{ marginTop: "0.25rem" }}>
        <Nav justify variant="tabs">
            <Nav.Item>
                <Nav.Link onClick={handleNewChat}>New Chat</Nav.Link>
            </Nav.Item>
            <Dropdown as={NavItem} onSelect={handleSwitchPersona}>
                <Dropdown.Toggle as={NavLink}>Personas</Dropdown.Toggle>
                <Dropdown.Menu >
                    {
                        PERSONAS.map(p => <Dropdown.Item key={p.name} eventKey={p.name} active={personaName === p.name}>{p.name}</Dropdown.Item>)
                    }
                </Dropdown.Menu>
            </Dropdown>
        </Nav>
        {storageError && <p role="alert">{storageError}</p>}
        <TextApp key={revision} persona={persona} messages={conversation.messages}
            setMessages={messages => setConversation(current => ({ ...current, messages }))}/>
    </Container>
}