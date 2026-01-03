#!/usr/bin/env node
/**
 * Check domain availability
 * Usage: node check.mjs domain1.com [domain2.io ...]
 */

import { apiCall, parseXmlElements } from "./lib.mjs";

const domains = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const jsonOutput = process.argv.includes("--json");

if (domains.length === 0) {
  console.error("Usage: node check.mjs domain1.com [domain2.io ...]");
  console.error("\nOptions:");
  console.error("  --json    Output as JSON");
  process.exit(1);
}

try {
  const xml = await apiCall("namecheap.domains.check", {
    DomainList: domains.join(","),
  });

  const results = parseXmlElements(xml, "DomainCheckResult");
  
  if (jsonOutput) {
    const output = results.map((r) => ({
      domain: r.Domain,
      available: r.Available === "true",
      premium: r.IsPremiumName === "true",
      premiumPrice: r.PremiumRegistrationPrice || null,
    }));
    console.log(JSON.stringify(output, null, 2));
  } else {
    for (const r of results) {
      const available = r.Available === "true";
      const premium = r.IsPremiumName === "true";
      
      let status = available ? "✅ AVAILABLE" : "❌ TAKEN";
      if (premium && available) {
        status += ` (Premium: $${r.PremiumRegistrationPrice})`;
      }
      
      console.log(`${r.Domain} - ${status}`);
    }
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
