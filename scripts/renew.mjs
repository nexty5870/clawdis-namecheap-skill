#!/usr/bin/env node
/**
 * Renew a domain
 * Usage: node renew.mjs domain.com [--confirm] [--years N]
 * 
 * ⚠️ This will charge your Namecheap account!
 */

import { apiCall, splitDomain, formatPrice, parseXmlElements } from "./lib.mjs";

const args = process.argv.slice(2);
const domain = args.find((a) => !a.startsWith("-"));
const confirm = args.includes("--confirm");
const yearsIdx = args.indexOf("--years");
const years = yearsIdx > -1 ? parseInt(args[yearsIdx + 1], 10) || 1 : 1;

if (!domain) {
  console.error("Usage: node renew.mjs domain.com [--confirm] [--years N]");
  console.error("\nOptions:");
  console.error("  --confirm    Actually renew (will charge your account)");
  console.error("  --years N    Renewal period (default: 1)");
  process.exit(1);
}

const { sld, tld } = splitDomain(domain);

try {
  // Get domain info
  const infoXml = await apiCall("namecheap.domains.getInfo", {
    DomainName: domain,
  });

  // Parse expiration
  const expMatch = infoXml.match(/ExpiredDate="([^"]+)"/);
  const currentExpiry = expMatch ? expMatch[1] : "Unknown";

  // Get renewal pricing
  const priceXml = await apiCall("namecheap.users.getPricing", {
    ProductType: "DOMAIN",
    ProductCategory: "RENEW",
    ProductName: tld,
  });

  const prices = parseXmlElements(priceXml, "Price");
  const price = prices.find((p) => p.Duration === String(years));
  const totalPrice = price?.YourPrice || price?.Price || "Unknown";

  console.log(`\n📋 Renewal Summary`);
  console.log(`─`.repeat(40));
  console.log(`Domain:          ${domain}`);
  console.log(`Current Expiry:  ${currentExpiry}`);
  console.log(`Renewal Period:  ${years} year(s)`);
  console.log(`Price:           ${formatPrice(totalPrice)}`);
  console.log(`─`.repeat(40));

  if (!confirm) {
    console.log(`\n⚠️  DRY RUN - No changes made.`);
    console.log(`\nTo renew, run:`);
    console.log(`  node renew.mjs ${domain} --confirm`);
    process.exit(0);
  }

  console.log(`\n🔄 Renewing ${domain}...`);

  const xml = await apiCall("namecheap.domains.renew", {
    DomainName: domain,
    Years: String(years),
  });

  if (xml.includes('Renew="true"') || xml.includes('DomainID=')) {
    console.log(`\n✅ Successfully renewed ${domain}!`);

    // Parse new expiry
    const renewResults = parseXmlElements(xml, "DomainRenewResult");
    const result = renewResults[0];

    if (result) {
      console.log(`\nRenewal Details:`);
      console.log(`  New Expiry:     ${result.DomainDetails?.ExpiredDate || "Check dashboard"}`);
      console.log(`  Transaction ID: ${result.TransactionID}`);
      console.log(`  Charged:        ${formatPrice(result.ChargedAmount)}`);
    }
  } else {
    console.log(`\n⚠️  Unexpected response. Check your Namecheap dashboard.`);
  }
} catch (err) {
  console.error(`\n❌ Renewal failed: ${err.message}`);
  process.exit(1);
}
