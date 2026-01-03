# 🌐 Clawdis Namecheap Skill

A [Clawdis](https://github.com/anthropics/clawdis) skill for domain registration and management via the Namecheap API.

![Demo](demo.jpg)
*Brainstorm app names → Check availability → Register domain - all in one conversation*

## Features

- ✅ **Check availability** - Single or bulk domain checks with premium pricing info
- 💰 **Get pricing** - Registration and renewal prices by TLD
- 🔍 **Search domains** - Find available domains based on keywords
- 📋 **List domains** - View all domains in your account with expiry dates
- 🛒 **Register domains** - Purchase new domains (with dry-run mode)
- 🔄 **Renew domains** - Extend domain registration
- 🌐 **Manage DNS** - List, add, and delete DNS records

## Installation

### 1. Clone to your Clawdis skills directory

```bash
cd ~/clawd/skills  # or wherever your skills live
git clone https://github.com/nexty5870/clawdis-namecheap-skill.git namecheap
```

### 2. Enable Namecheap API Access

1. Log into [Namecheap](https://www.namecheap.com)
2. Go to **Profile → Tools → API Access**
3. Enable API access (requires account balance or purchase history)
4. Copy your API key

### 3. Whitelist Your Server IP

Namecheap requires IP whitelisting for security:

1. Go to **Profile → Tools → API Access**
2. Add your server's public IP to the whitelist

```bash
# Find your public IP
curl -s https://api.ipify.org
```

### 4. Set Environment Variables

Add to your `~/.bashrc` or environment:

```bash
export NAMECHEAP_API_USER="your_namecheap_username"
export NAMECHEAP_API_KEY="your_api_key"

# Optional: For domain registration, set contact info
export NAMECHEAP_FIRST_NAME="John"
export NAMECHEAP_LAST_NAME="Doe"
export NAMECHEAP_ADDRESS="123 Main St"
export NAMECHEAP_CITY="New York"
export NAMECHEAP_STATE="NY"
export NAMECHEAP_POSTAL="10001"
export NAMECHEAP_COUNTRY="US"
export NAMECHEAP_PHONE="+1.2125551234"
export NAMECHEAP_EMAIL="john@example.com"
```

### 5. Sandbox Mode (Optional)

For testing without real purchases:

```bash
export NAMECHEAP_SANDBOX="true"
```

Get sandbox credentials at: https://www.sandbox.namecheap.com

## Usage

All scripts require Node.js 18+.

### Check Domain Availability

```bash
node scripts/check.mjs example.com
node scripts/check.mjs example.com example.io example.app
node scripts/check.mjs example.com --json
```

Output:
```
example.com - ❌ TAKEN
example.io - ✅ AVAILABLE
example.app - ✅ AVAILABLE (Premium: $299.00)
```

### Get TLD Pricing

```bash
node scripts/price.mjs com
node scripts/price.mjs io app dev co
```

Output:
```
TLD         Register    Renew       ICANN Fee
────────────────────────────────────────────────────────────
.com        $9.58       $14.58      $0.18
.io         $32.98      $32.98      -
.app        $12.98      $12.98      $0.20
```

### Search Available Domains

Find available domains based on keywords:

```bash
node scripts/search.mjs myawesome
node scripts/search.mjs cool startup
```

Output:
```
🔍 Search results for: cool startup

✅ Available:
   coolstartup.io
   coolstartup.app
   coolstartup.dev
   cool-startup.com

❌ Taken:
   coolstartup.com, coolstartup.net
```

### List Your Domains

```bash
node scripts/list.mjs                # All domains
node scripts/list.mjs --expiring     # Expiring within 60 days
node scripts/list.mjs --json         # JSON output
```

### Register a Domain

```bash
# Dry run (shows what would happen)
node scripts/register.mjs example.com

# Actually register (charges your account!)
node scripts/register.mjs example.com --confirm

# Multi-year registration
node scripts/register.mjs example.com --years 2 --confirm
```

⚠️ **Warning:** Using `--confirm` will charge your Namecheap account balance!

### Renew a Domain

```bash
# Dry run
node scripts/renew.mjs example.com

# Actually renew
node scripts/renew.mjs example.com --confirm
```

### Manage DNS Records

```bash
# List all DNS records
node scripts/dns.mjs example.com

# Add records
node scripts/dns.mjs example.com --add A @ 192.168.1.1
node scripts/dns.mjs example.com --add CNAME www @
node scripts/dns.mjs example.com --add MX @ mail.example.com --priority 10
node scripts/dns.mjs example.com --add TXT @ "v=spf1 include:_spf.google.com ~all"

# Delete records
node scripts/dns.mjs example.com --delete A @
node scripts/dns.mjs example.com --delete CNAME www
```

## Using with Clawdis

Once installed, Clawdis (Claude) can use this skill automatically. Example interactions:

> **You:** Find me a domain for my new todo app  
> **Claude:** *runs search.mjs* Here are available options: todoflow.io ✅, mytodo.app ✅...

> **You:** Register todoflow.io  
> **Claude:** *runs register.mjs --confirm* Done! todoflow.io is registered.

> **You:** Point it to my server at 1.2.3.4  
> **Claude:** *runs dns.mjs --add A @ 1.2.3.4* DNS updated!

## Requirements

- Node.js 18+
- Namecheap account with API access enabled
- Whitelisted IP address
- Account balance for registration/renewal

## File Structure

```
namecheap/
├── SKILL.md          # Clawdis skill definition
├── README.md         # This file
├── LICENSE           # MIT License
├── package.json
└── scripts/
    ├── lib.mjs       # Shared utilities & API client
    ├── check.mjs     # Check domain availability
    ├── price.mjs     # Get TLD pricing
    ├── search.mjs    # Search for available domains
    ├── list.mjs      # List domains in account
    ├── register.mjs  # Register new domains
    ├── renew.mjs     # Renew existing domains
    └── dns.mjs       # Manage DNS records
```

## Security Notes

- Never commit your API key to version control
- Use environment variables for credentials
- The skill includes WhoisGuard by default for privacy
- Consider using sandbox mode for testing

## License

MIT © 2026 Quentin Daems

## Contributing

PRs welcome! Please ensure no credentials are included in commits.
