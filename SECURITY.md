# Security Policy

This document outlines security practices for Agri Terminal.

## Reporting Security Issues

If you discover a security vulnerability, please **do not** create a public issue.

Instead, send an email to: security@example.com

Include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if known)

## Security Best Practices

### For Users

1. **API Key Management**
   - Never share your Gemini API key
   - Rotate keys periodically
   - Use environment variables, never hardcode keys

2. **File Uploads**
   - Only upload images from trusted sources
   - Be cautious with sensitive agricultural data
   - Files are processed and not stored

3. **Browser Security**
   - Use modern, updated browsers
   - Be aware of phishing attempts
   - Check the URL before entering API keys

### For Developers

1. **Code Review**
   - All code changes should be reviewed
   - Pay attention to input validation
   - Check for XSS vulnerabilities

2. **Dependencies**
   - Run `npm audit` regularly
   - Keep dependencies updated
   - Review security advisories

3. **Secrets Management**
   - Never commit `.env` files
   - Use different API keys for dev/staging/production
   - Rotate keys if accidentally exposed

## Known Security Considerations

### Client-Side Storage

- API keys are stored in localStorage for user convenience
- This is a trade-off between security and usability
- Users should be informed of this choice

### Rate Limiting

- API endpoints are rate-limited to prevent abuse
- AI endpoints have stricter limits due to API costs
- Limits are per-IP address

### Content Security

- All user-generated content is sanitized using DOMPurify
- This prevents XSS attacks in chat messages
- Image uploads are validated for size and type

## Data Privacy

- No personal data is collected
- Chat messages are processed by Google Gemini API
- Images are analyzed and not stored
- Location data is used only for agricultural context

## License

This project is provided as-is without warranty. Users are responsible for:
- Their own API key usage and costs
- Compliance with local regulations
- Security of their deployment

## Security Updates

Security updates will be:
- Documented in this file
- Included in new releases
- Announced when critical
