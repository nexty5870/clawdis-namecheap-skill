#!/usr/bin/env node
/**
 * List domains in your Namecheap account
 * Usage: node list.mjs [--expiring] [--json]
 */

import { apiCall, parseXmlElements } from "./lib.mjs";

const expiring = process.argv.includes("--expiring");
const jsonOutput = process.argv.includes("--json");

try {
  const xml = await apiCall("namecheap.domains.getList", {
    PageSize: "100",
    SortBy: "ExpireDate",
  });

  let domains = parseXmlElements(xml, "Domain");

  // Filter expiring (within 60 days)
  if (expiring) {
    const now = new Date();
    const sixtyDays = 60 * 24 * 60 * 60 * 1000;
    domains = domains.filter((d) => {
      const expires = new Date(d.Expires);
      return expires - now < sixtyDays;
    });
  }

  if (jsonOutput) {
    const output = domains.map((d) => ({
      domain: d.Name,
      expires: d.Expires,
      created: d.Created,
      autoRenew: d.AutoRenew === "true",
      locked: d.IsLocked === "true",
      whoisGuard: d.WhoisGuard,
    }));
    console.log(JSON.stringify(output, null, 2));
  } else {
    if (domains.length === 0) {
      console.log(expiring ? "No domains expiring soon." : "No domains found.");
      process.exit(0);
    }

    console.log(expiring ? "\n⚠️  Domains expiring soon:\n" : "\n📋 Your domains:\n");
    console.log("Domain\t\t\t\tExpires\t\t\tAuto-Renew");
    console.log("─".repeat(70));

    for (const d of domains) {
      const name = d.Name.padEnd(28);
      const expires = d.Expires;
      const autoRenew = d.AutoRenew === "true" ? "✓" : "✗";
      
      // Highlight if expiring within 30 days
      const expiresDate = new Date(d.Expires);
      const daysLeft = Math.ceil((expiresDate - new Date()) / (1000 * 60 * 60 * 24));
      const warning = daysLeft <= 30 ? " ⚠️" : "";
      
      console.log(`${name}${expires}${warning}\t${autoRenew}`);
    }

    console.log(`\nTotal: ${domains.length} domain(s)`);
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
