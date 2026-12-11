import React, { useEffect, useRef, useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { BeatLoader } from 'react-spinners';

import TextAppMessageList from './TextAppMessageList';
import Constants from '../constants/Constants';

function TextApp(props) {

    // Set to true to block the user from sending another message
    const [isLoading, setIsLoading] = useState(false);

    const { messages, setMessages, persona } = props;
    const [error, setError] = useState('');
    const inputRef = useRef();
    const pending = useRef(null);
    useEffect(() => () => pending.current?.abort(), []);

    async function handleSend(e) {
        e?.preventDefault();
        const input = inputRef.current.value?.trim();
        if (!input || pending.current) return;
        const controller = new AbortController();
        pending.current = controller;
        const history = [...messages, { role: Constants.Roles.User, content: input }];
        setMessages(history);
        inputRef.current.value = '';
        setError('');
        setIsLoading(true);
        try {
            const response = await fetch('https://cs571api.cs.wisc.edu/rest/s26/hw10/completions', {
                method: 'POST', signal: controller.signal,
                headers: { 'Content-Type': 'application/json', 'X-CS571-ID': globalThis.CS571.getBadgerId() },
                body: JSON.stringify([{ role: Constants.Roles.Developer, content: persona.prompt }, ...history])
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.msg || 'Unable to get a reply. Please try again.');
            if (typeof data.msg !== 'string') throw new Error('The server returned an invalid reply.');
            if (!controller.signal.aborted) setMessages([...history, { role: Constants.Roles.Assistant, content: data.msg }]);
        } catch (err) {
            if (!controller.signal.aborted) setError(err.message);
        } finally {
            if (!controller.signal.aborted) {
                pending.current = null;
                setIsLoading(false);
            }
        }
    }

    return (
        <div className="app">
            <TextAppMessageList messages={messages.filter(m => [Constants.Roles.User, Constants.Roles.Assistant].includes(m.role))}/>
            {error && <p role="alert">{error}</p>}
            {isLoading ? <BeatLoader color="#36d7b7"/> : <></>}
            <div className="input-area">
                <Form className="inline-form" onSubmit={handleSend}>
                    <Form.Control
                        ref={inputRef}
                        style={{ marginRight: "0.5rem", display: "flex" }}
                        placeholder="Type a message..."
                        aria-label='Type and submit to send a message.'
                    />
                    <Button type='submit' disabled={isLoading}>Send</Button>
                </Form>
            </div>
        </div>
    );
}

export default TextApp;
