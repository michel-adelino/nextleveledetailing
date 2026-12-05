import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { conciergeReply } from '../lib/concierge'
import { useStore } from '../state/store'

type Message = { role: 'bot' | 'user'; text: string; book?: boolean }

const STARTERS = ['Underground garage?', 'What is in Diamond?', 'Do you do the roof?']

export function Concierge() {
  const { catalog } = useStore()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'bot',
      text: 'Ask about the menu, a neighborhood, or a house rule. Answers stay inside the published services and policies.',
    },
  ])
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight })
  }, [messages, open])

  function ask(value: string) {
    const trimmed = value.trim()
    if (!trimmed) return
    const reply = conciergeReply(trimmed, catalog)
    setMessages((current) => [...current, { role: 'user', text: trimmed }, { role: 'bot', ...reply }])
    setText('')
    setOpen(true)
  }

  return (
    <div className="concierge">
      <button type="button" className="chat-launch" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className="chat-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18">
            <path
              d="M5 6.5h14v9H8.2L5 18.2V6.5z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
        </span>
        Concierge
      </button>
      <p className="fine">Menu, corridor, and house rules only. No pop-ups.</p>
      {open && (
        <div className="chat">
          <div className="log" ref={logRef}>
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={message.role === 'user' ? 'bubble user' : 'bubble'}>
                <p>{message.text}</p>
                {message.book && (
                  <Link to="/book" className="text-btn">
                    Book a window
                  </Link>
                )}
              </div>
            ))}
          </div>
          <div className="suggest">
            {STARTERS.map((prompt) => (
              <button type="button" key={prompt} onClick={() => ask(prompt)}>
                {prompt}
              </button>
            ))}
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              ask(text)
            }}
          >
            <label className="field">
              <span className="sr">Question</span>
              <input
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Ask about a service or a city"
                aria-label="Question"
              />
            </label>
            <button type="submit" className="btn btn-gold">
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
