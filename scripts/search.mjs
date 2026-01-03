#!/usr/bin/env node
/**
 * Search for available domain names
 * Usage: node search.mjs keyword1 [keyword2 ...]
 */

import { apiCall, parseXmlElements } from "./lib.mjs";

const keywords = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const jsonOutput = process.argv.includes("--json");

if (keywords.length === 0) {
  console.error("Usage: node search.mjs keyword1 [keyword2 ...]");
  console.error("\nExamples:");
  console.error("  node search.mjs myawesome");
  console.error("  node search.mjs cool startup app");
  process.exit(1);
}

// Common TLDs to check
const tlds = ["com", "io", "app", "dev", "co", "net", "org", "ai", "xyz"];

try {
  // Generate domain combinations
  const searchTerm = keywords.join("");
  const domains = tlds.map((tld) => `${searchTerm}.${tld}`);

  // Also try with hyphens if multiple keywords
  if (keywords.length > 1) {
    const hyphenated = keywords.join("-");
    tlds.slice(0, 4).forEach((tld) => domains.push(`${hyphenated}.${tld}`));
  }

  const xml = await apiCall("namecheap.domains.check", {
    DomainList: domains.join(","),
  });

  const results = parseXmlElements(xml, "DomainCheckResult");
  const available = results.filter((r) => r.Available === "true");
  const taken = results.filter((r) => r.Available !== "true");

  if (jsonOutput) {
    console.log(
      JSON.stringify(
        {
          available: available.map((r) => ({
            domain: r.Domain,
            premium: r.IsPremiumName === "true",
            price: r.PremiumRegistrationPrice || null,
          })),
          taken: taken.map((r) => r.Domain),
        },
        null,
        2
      )
    );
  } else {
    console.log(`\n🔍 Search results for: ${keywords.join(" ")}\n`);

    if (available.length > 0) {
      console.log("✅ Available:");
      for (const r of available) {
        const premium =
          r.IsPremiumName === "true"
            ? ` (Premium: $${r.PremiumRegistrationPrice})`
            : "";
        console.log(`   ${r.Domain}${premium}`);
      }
    } else {
      console.log("❌ No domains available with common TLDs");
    }

    if (taken.length > 0) {
      console.log("\n❌ Taken:");
      console.log(`   ${taken.map((r) => r.Domain).join(", ")}`);
    }
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
