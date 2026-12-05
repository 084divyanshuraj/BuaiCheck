# Rules

## Design
- NOT an AI wrapper: no purple/blue, no gradients, no glassmorphism, no sparkle icons, no chat bubbles
- Feel: a printed field guide. Flat, solid, high contrast
- Colours: background #F7F1E3, text #17261C, green #1F5C3A, wheat #E8B53A, soil #7A4B27, danger #A8321F
- System fonts only; body 18px or larger
- Touch targets 48px or larger, one primary action per screen
- Mobile first at 360px width
- Inline SVG icons, always with a text label
- Always visible Online/Offline status

## Language
All UI, code, comments and docs in simple English.

## Code
- TypeScript strict, small files, no unused dependencies
- Initial JS under 100 KB gzipped
- Handle loading, empty, error and offline states

## Accessibility
Semantic HTML, labels, visible focus, keyboard support, aria-live for results, colour never the only signal.

## Security
- API key only in server environment variables
- .env in .gitignore, commit .env.example
- Render AI output as text, never as HTML

## Git
Public repo, commit after every phase.
