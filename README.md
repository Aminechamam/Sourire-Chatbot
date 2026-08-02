# AI Chatbot Widget — Portfolio Project

A client-facing AI chatbot: embeddable widget + backend, powered by Claude, with FAQ answering and lead capture. Built as a portfolio piece for freelance chatbot gigs (Fiverr/Upwork).

## What's in here

```
ai-chatbot-widget/
├── server/
│   ├── server.js           # Express backend, calls Claude, handles chat + leads
│   ├── package.json
│   ├── .env.example
│   └── knowledge-base.json # Business info — swap this per client
├── widget/
│   ├── chat-widget.js      # Embeddable widget, vanilla JS, no dependencies
│   └── chat-widget.css
├── demo.html                # Fake "Sourire Dental Clinic" site showing the widget live
└── README.md
```

## 1. Run it locally

1. Get an Anthropic API key: console.anthropic.com → Settings → API Keys.
2. In `server/`, copy `.env.example` to `.env` and paste your key in.
3. Install and run:
   ```
   cd server
   npm install
   npm start
   ```
   Server starts on `http://localhost:3000`.
4. Open `demo.html` directly in your browser (double-click it, or use a simple local server like VS Code's Live Server extension). Click the chat bubble bottom-right and try it.

Leads submitted through the "Book an appointment" form are saved to `server/leads.json`.

## 2. Customize for a real client

Everything the bot knows lives in `server/knowledge-base.json`. To pitch this to a real business:

1. Get their FAQs, hours, prices, services from them (a 15-minute call or a form).
2. Replace the contents of `knowledge-base.json` with their info.
3. Update `window.ChatWidgetConfig` in their site's embed snippet (business name, greeting, brand color).
4. Test it yourself first — ask it 10-15 realistic customer questions before handing it over.

The bot is instructed to only use what's in `knowledge-base.json` and never invent prices or policies — keep that guardrail, it's what prevents embarrassing hallucinations in front of a client's customers.

## 3. Deploy it so a client can actually use it

The backend needs to run somewhere always-on (not your laptop). Free/cheap options that work well for a small business chatbot:

- **Render** (render.com) — free tier web service, deploy straight from a GitHub repo.
- **Railway** (railway.app) — similar, usage-based pricing, very simple.

Steps (Render example):
1. Push this project to a GitHub repo.
2. On Render: New → Web Service → connect the repo, root directory `server/`.
3. Build command: `npm install`. Start command: `npm start`.
4. Add environment variable `ANTHROPIC_API_KEY` in Render's dashboard.
5. Render gives you a URL like `https://yourbot.onrender.com` — that's your `apiBase`.

Then the client embeds this on their actual site:
```html
<link rel="stylesheet" href="https://yourbot.onrender.com/widget/chat-widget.css">
<script>
  window.ChatWidgetConfig = {
    apiBase: "https://yourbot.onrender.com",
    businessName: "Their Business Name",
    greeting: "Hi! How can I help you today?",
    primaryColor: "#your-brand-color"
  };
</script>
<script src="https://yourbot.onrender.com/widget/chat-widget.js"></script>
```

That's it — no code changes needed on their end.

## 4. Costs to be upfront about with clients

- Anthropic API usage is pay-per-use (cheap for FAQ-volume traffic, but not free). Either bake a small monthly fee into your price, or have the client create their own API key so they pay for their own usage.
- Render/Railway free tiers sleep after inactivity, causing a slow first response. For a paying client, budget ~$5-7/month for an always-on instance.

Be upfront about this in your pitch — "there's a small monthly hosting/API cost (~$X), on top of my one-time build fee" is normal and expected, don't eat it silently.

## 5. Using this for your Fiverr/Upwork gig

- Deploy the demo (`demo.html` + widget) somewhere public (GitHub Pages for the static site, Render for the backend) so you have a live link to show, not just a screen recording.
- Record a 60-90 second screen capture of a conversation (ask about hours, prices, then book an appointment) — this is your gig's showcase video/gif.
- When a client orders, your workflow is: get their FAQ info → swap `knowledge-base.json` → update the embed snippet with their brand color/name → deploy → test → hand off.
