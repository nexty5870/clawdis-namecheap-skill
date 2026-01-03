/**
 * Shared utilities for Namecheap API
 */

const SANDBOX_URL = "https://api.sandbox.namecheap.com/xml.response";
const PROD_URL = "https://api.namecheap.com/xml.response";

export function getConfig() {
  const apiUser = process.env.NAMECHEAP_API_USER;
  const apiKey = process.env.NAMECHEAP_API_KEY;
  const sandbox = process.env.NAMECHEAP_SANDBOX === "true";

  if (!apiUser || !apiKey) {
    console.error("Error: NAMECHEAP_API_USER and NAMECHEAP_API_KEY required");
    console.error("\nSetup instructions:");
    console.error("1. Enable API at: https://www.namecheap.com/myaccount/profile/tools/api");
    console.error("2. Whitelist your IP address");
    console.error("3. Set environment variables:");
    console.error('   export NAMECHEAP_API_USER="your_username"');
    console.error('   export NAMECHEAP_API_KEY="your_api_key"');
    process.exit(1);
  }

  return {
    apiUser,
    apiKey,
    sandbox,
    baseUrl: sandbox ? SANDBOX_URL : PROD_URL,
  };
}

export async function getPublicIP() {
  // Check if manually set
  if (process.env.NAMECHEAP_CLIENT_IP) {
    return process.env.NAMECHEAP_CLIENT_IP;
  }
  
  try {
    const res = await fetch("https://api.ipify.org?format=json");
    const data = await res.json();
    return data.ip;
  } catch {
    console.error("Warning: Could not detect public IP. Set NAMECHEAP_CLIENT_IP manually.");
    return "127.0.0.1";
  }
}

export async function apiCall(command, params = {}) {
  const config = getConfig();
  const clientIp = await getPublicIP();

  const url = new URL(config.baseUrl);
  url.searchParams.set("ApiUser", config.apiUser);
  url.searchParams.set("ApiKey", config.apiKey);
  url.searchParams.set("UserName", config.apiUser);
  url.searchParams.set("ClientIp", clientIp);
  url.searchParams.set("Command", command);

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const res = await fetch(url.toString());
  const xml = await res.text();

  // Check for errors
  if (xml.includes('Status="ERROR"')) {
    const errors = [...xml.matchAll(/<Error[^>]*Number="(\d+)"[^>]*>([^<]+)<\/Error>/g)];
    if (errors.length > 0) {
      const errorMsgs = errors.map(e => `[${e[1]}] ${e[2]}`).join("; ");
      throw new Error(errorMsgs);
    }
    throw new Error("Unknown API error");
  }

  return xml;
}

export function parseXmlAttribute(xml, tag, attr) {
  const regex = new RegExp(`<${tag}[^>]*${attr}="([^"]*)"`, "gi");
  const matches = [...xml.matchAll(regex)];
  return matches.map((m) => m[1]);
}

export function parseXmlElements(xml, tag) {
  const regex = new RegExp(`<${tag}([^>]*)(?:>([^<]*)<\/${tag}>|/>)`, "gi");
  const matches = [...xml.matchAll(regex)];
  
  return matches.map((m) => {
    const attrs = {};
    const attrRegex = /(\w+)="([^"]*)"/g;
    let attrMatch;
    while ((attrMatch = attrRegex.exec(m[1])) !== null) {
      attrs[attrMatch[1]] = attrMatch[2];
    }
    if (m[2]) {
      attrs._text = m[2];
    }
    return attrs;
  });
}

export function getContactInfo() {
  const contact = {
    FirstName: process.env.NAMECHEAP_FIRST_NAME,
    LastName: process.env.NAMECHEAP_LAST_NAME,
    Address1: process.env.NAMECHEAP_ADDRESS,
    City: process.env.NAMECHEAP_CITY,
    StateProvince: process.env.NAMECHEAP_STATE,
    PostalCode: process.env.NAMECHEAP_POSTAL,
    Country: process.env.NAMECHEAP_COUNTRY,
    Phone: process.env.NAMECHEAP_PHONE,
    EmailAddress: process.env.NAMECHEAP_EMAIL,
  };

  const missing = Object.entries(contact)
    .filter(([_, v]) => !v)
    .map(([k]) => k);

  if (missing.length > 0) {
    console.error("Error: Missing contact information for registration.");
    console.error("\nSet these environment variables:");
    console.error("  NAMECHEAP_FIRST_NAME, NAMECHEAP_LAST_NAME");
    console.error("  NAMECHEAP_ADDRESS, NAMECHEAP_CITY, NAMECHEAP_STATE");
    console.error("  NAMECHEAP_POSTAL, NAMECHEAP_COUNTRY");
    console.error("  NAMECHEAP_PHONE (format: +1.2125551234)");
    console.error("  NAMECHEAP_EMAIL");
    process.exit(1);
  }

  return contact;
}

export function formatPrice(price) {
  return `$${parseFloat(price).toFixed(2)}`;
}

export function splitDomain(domain) {
  const parts = domain.toLowerCase().split(".");
  return {
    sld: parts[0],
    tld: parts.slice(1).join("."),
  };
}
