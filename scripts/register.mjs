#!/usr/bin/env node
/**
 * Register a domain
 * Usage: node register.mjs domain.com [--confirm] [--years N]
 * 
 * ⚠️ This will charge your Namecheap account!
 */

import { apiCall, getContactInfo, splitDomain, formatPrice, parseXmlElements } from "./lib.mjs";

const args = process.argv.slice(2);
const domain = args.find((a) => !a.startsWith("-"));
const confirm = args.includes("--confirm");
const yearsIdx = args.indexOf("--years");
const years = yearsIdx > -1 ? parseInt(args[yearsIdx + 1], 10) || 1 : 1;

if (!domain) {
  console.error("Usage: node register.mjs domain.com [--confirm] [--years N]");
  console.error("\nOptions:");
  console.error("  --confirm    Actually register (will charge your account)");
  console.error("  --years N    Registration period (default: 1)");
  console.error("\n⚠️  Without --confirm, this is a dry run.");
  process.exit(1);
}

const { sld, tld } = splitDomain(domain);

try {
  // First check availability
  const checkXml = await apiCall("namecheap.domains.check", {
    DomainList: domain,
  });

  const checkResults = parseXmlElements(checkXml, "DomainCheckResult");
  const check = checkResults[0];

  if (check?.Available !== "true") {
    console.error(`❌ ${domain} is not available for registration.`);
    process.exit(1);
  }

  // Get pricing
  const priceXml = await apiCall("namecheap.users.getPricing", {
    ProductType: "DOMAIN",
    ProductCategory: "REGISTER",
    ProductName: tld,
  });

  const prices = parseXmlElements(priceXml, "Price");
  const price = prices.find((p) => p.Duration === String(years));
  const totalPrice = price?.YourPrice || price?.Price || "Unknown";
  const icannFee = price?.AdditionalCost || "0";

  console.log(`\n📋 Registration Summary`);
  console.log(`─`.repeat(40));
  console.log(`Domain:     ${domain}`);
  console.log(`Period:     ${years} year(s)`);
  console.log(`Price:      ${formatPrice(totalPrice)}`);
  if (parseFloat(icannFee) > 0) {
    console.log(`ICANN Fee:  ${formatPrice(icannFee)}`);
  }
  console.log(`─`.repeat(40));

  if (!confirm) {
    console.log(`\n⚠️  DRY RUN - No changes made.`);
    console.log(`\nTo register, run:`);
    console.log(`  node register.mjs ${domain} --confirm`);
    process.exit(0);
  }

  // Get contact info
  const contact = getContactInfo();

  // Build registration params
  const params = {
    DomainName: domain,
    Years: String(years),
    AddFreeWhoisguard: "yes",
    WGEnabled: "yes",
  };

  // Add contact info for all types
  for (const type of ["Registrant", "Tech", "Admin", "AuxBilling"]) {
    for (const [key, value] of Object.entries(contact)) {
      params[`${type}${key}`] = value;
    }
  }

  console.log(`\n🔄 Registering ${domain}...`);

  const xml = await apiCall("namecheap.domains.create", params);

  if (xml.includes('Registered="true"')) {
    console.log(`\n✅ Successfully registered ${domain}!`);

    // Parse transaction details
    const domainResults = parseXmlElements(xml, "DomainCreateResult");
    const result = domainResults[0];

    if (result) {
      console.log(`\nTransaction Details:`);
      console.log(`  Domain ID:      ${result.DomainID}`);
      console.log(`  Transaction ID: ${result.TransactionID}`);
      console.log(`  Charged:        ${formatPrice(result.ChargedAmount)}`);
      console.log(`  Order ID:       ${result.OrderID}`);
    }

    console.log(`\n🎉 Your domain is ready!`);
    console.log(`   Dashboard: https://ap.www.namecheap.com/domains/domaincontrolpanel/${domain}`);
  } else {
    console.log(`\n⚠️  Unexpected response. Check your Namecheap dashboard.`);
  }
} catch (err) {
  console.error(`\n❌ Registration failed: ${err.message}`);
  process.exit(1);
}
