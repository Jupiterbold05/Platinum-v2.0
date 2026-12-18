# Nexus-v92 behavior audit — obfuscated release

Runtime JavaScript under the project root, `lib`, `data`, and `plugins` has been obfuscated for deployment. Tests and maintenance tools remain readable. No dependencies, session data, runtime databases, `.env` files, or other local runtime state are included.

Install dependencies after extraction with:

```bash
npm ci
```
