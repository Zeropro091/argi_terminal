# Production Deployment Guide

This guide covers deploying Agri Terminal to production.

## Prerequisites

- Node.js 20+
- Docker and Docker Compose (optional)
- Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
- A server with at least 1GB RAM and 1 CPU core

## Environment Setup

### 1. Environment Variables

Create a `.env` file in the `argi/` directory:

```bash
# Required: Gemini API Key
GEMINI_API_KEY=your_api_key_here

# Optional: Override defaults
PORT=3000
NODE_ENV=production
APP_URL=https://your-domain.com
```

**IMPORTANT**: Never commit `.env` files to version control. The `.gitignore` is configured to prevent this.

### 2. Install Dependencies

```bash
cd argi
npm install
```

### 3. Build the Application

```bash
npm run build
```

## Deployment Options

### Option A: Direct Node.js Deployment

```bash
# Start the production server
npm start
```

The server will:
- Run on port 3000 (configurable via PORT env var)
- Serve static files from `dist/`
- Provide API proxy endpoints
- Include rate limiting and security headers

### Option B: Docker Deployment

#### Using Docker Compose (Recommended)

```bash
cd argi
docker-compose up -d
```

#### Manual Docker Build

```bash
cd argi
docker build -t agriterminal:latest .
docker run -p 3000:3000 --env-file .env agriterminal:latest
```

### Option C: Cloud Deployment

#### Vercel / Netlify

1. Connect your repository
2. Set environment variables in your dashboard:
   - `GEMINI_API_KEY`
   - `NODE_ENV=production`
3. Deploy!

Note: You may need to add a `vercel.json` or `netlify.toml` configuration for proper server handling.

#### Railway / Render / Fly.io

1. Create a new web service
2. Connect your repository
3. Set build command: `npm run build`
4. Set start command: `npm start`
5. Add environment variables

## Security Considerations

### API Key Protection

- Never expose API keys in client-side code
- Use the proxy endpoints (`/api/ai/chat`, `/api/ai/vision`) which keep keys server-side
- Rotate keys periodically

### Rate Limiting

The application includes built-in rate limiting:
- General API: 100 requests per 15 minutes
- AI endpoints: 30 requests per 15 minutes

Adjust these in `server.ts` if needed.

### CORS

The API is designed to work with the same-origin policy. If you need to enable CORS for a frontend domain, modify the helmet configuration in `server.ts`.

## Monitoring

### Health Check

```bash
curl https://your-domain.com/api/health
```

Should return: `{"status":"ok","timestamp":"..."}`

### Logs

Logs are output to console. In production:
- Use a process manager like PM2 to capture logs
- Or container logging (Docker, cloud platform)

## Scaling

### Horizontal Scaling

For multiple instances:
1. Use a load balancer (nginx, HAProxy, cloud LB)
2. Configure sticky sessions if using AI chat
3. Consider adding Redis for shared state

### Database

Current version uses localStorage for user preferences. For production scaling:
- Consider adding a database (PostgreSQL, MongoDB)
- Implement proper user authentication
- Store chat history server-side

## Backup

- Back up the `.env` file securely
- If using a database, implement regular backups
- Git repository contains all application code

## Troubleshooting

### "API Key Required" Error

- Ensure `GEMINI_API_KEY` is set in `.env`
- Check the key is valid at [Google AI Studio](https://makersuite.google.com/app/apikey)

### "Too Many Requests" Error

- Rate limit has been reached
- Wait 15 minutes before trying again
- Adjust rate limits in `server.ts` if needed

### Build Failures

- Ensure Node.js version is 20+
- Try deleting `node_modules` and `package-lock.json`
- Run `npm install` again

## Support

For issues or questions:
- Check the [main README](../README_PYTHON.md) for Python CLI docs
- Review [CLAUDE.md](../CLAUDE.md) for development guidance
- Open an issue on GitHub repository
