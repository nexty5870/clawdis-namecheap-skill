#!/usr/bin/env node
/**
 * Get domain pricing by TLD
 * Usage: node price.mjs com [io app dev ...]
 */

import { apiCall, parseXmlElements, formatPrice } from "./lib.mjs";

const tlds = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const jsonOutput = process.argv.includes("--json");

if (tlds.length === 0) {
  console.error("Usage: node price.mjs com [io app dev ...]");
  console.error("\nExamples:");
  console.error("  node price.mjs com");
  console.error("  node price.mjs io app dev co");
  process.exit(1);
}

try {
  const results = [];

  for (const tld of tlds) {
    // Get registration price
    const regXml = await apiCall("namecheap.users.getPricing", {
      ProductType: "DOMAIN",
      ProductCategory: "REGISTER",
      ProductName: tld,
    });

    // Get renewal price
    const renewXml = await apiCall("namecheap.users.getPricing", {
      ProductType: "DOMAIN",
      ProductCategory: "RENEW",
      ProductName: tld,
    });

    // Parse prices (1-year duration)
    const regPrices = parseXmlElements(regXml, "Price");
    const renewPrices = parseXmlElements(renewXml, "Price");

    const reg1yr = regPrices.find((p) => p.Duration === "1");
    const renew1yr = renewPrices.find((p) => p.Duration === "1");

    results.push({
      tld: `.${tld}`,
      register: reg1yr?.YourPrice || reg1yr?.Price || "N/A",
      renew: renew1yr?.YourPrice || renew1yr?.Price || "N/A",
      icannFee: reg1yr?.AdditionalCost || "0",
    });
  }

  if (jsonOutput) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    console.log("TLD\t\tRegister\tRenew\t\tICANN Fee");
    console.log("─".repeat(60));
    for (const r of results) {
      const reg = r.register !== "N/A" ? formatPrice(r.register) : "N/A";
      const renew = r.renew !== "N/A" ? formatPrice(r.renew) : "N/A";
      const icann = r.icannFee !== "0" ? formatPrice(r.icannFee) : "-";
      console.log(`${r.tld}\t\t${reg}\t\t${renew}\t\t${icann}`);
    }
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
