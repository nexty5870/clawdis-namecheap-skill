#!/usr/bin/env node
/**
 * Manage DNS records for a domain
 * Usage: 
 *   node dns.mjs domain.com                           # List records
 *   node dns.mjs domain.com --add A @ 1.2.3.4        # Add record
 *   node dns.mjs domain.com --add CNAME www @        # Add CNAME
 *   node dns.mjs domain.com --delete A @             # Delete record
 */

import { apiCall, splitDomain, parseXmlElements } from "./lib.mjs";

const args = process.argv.slice(2);
const domain = args.find((a) => !a.startsWith("-"));

if (!domain) {
  console.error("Usage:");
  console.error("  node dns.mjs domain.com                        # List records");
  console.error("  node dns.mjs domain.com --add TYPE HOST VALUE  # Add record");
  console.error("  node dns.mjs domain.com --delete TYPE HOST     # Delete record");
  console.error("\nExamples:");
  console.error("  node dns.mjs example.com --add A @ 192.168.1.1");
  console.error("  node dns.mjs example.com --add CNAME www @");
  console.error("  node dns.mjs example.com --add MX @ mail.example.com --priority 10");
  console.error("  node dns.mjs example.com --add TXT @ 'v=spf1 include:_spf.google.com ~all'");
  process.exit(1);
}

const { sld, tld } = splitDomain(domain);
const addIdx = args.indexOf("--add");
const deleteIdx = args.indexOf("--delete");
const priorityIdx = args.indexOf("--priority");
const ttlIdx = args.indexOf("--ttl");

const priority = priorityIdx > -1 ? args[priorityIdx + 1] : "10";
const ttl = ttlIdx > -1 ? args[ttlIdx + 1] : "1800";

try {
  // Get current records
  const currentXml = await apiCall("namecheap.domains.dns.getHosts", {
    SLD: sld,
    TLD: tld,
  });

  let records = parseXmlElements(currentXml, "host");

  // List mode
  if (addIdx === -1 && deleteIdx === -1) {
    console.log(`\n📋 DNS Records for ${domain}\n`);
    
    if (records.length === 0) {
      console.log("No DNS records found.");
    } else {
      console.log("Type\t\tHost\t\tValue\t\t\t\tTTL");
      console.log("─".repeat(70));
      
      for (const r of records) {
        const type = (r.Type || "").padEnd(8);
        const host = (r.Name || "@").padEnd(12);
        const value = (r.Address || "").substring(0, 32).padEnd(32);
        const recordTtl = r.TTL || "1800";
        console.log(`${type}${host}${value}${recordTtl}`);
      }
    }
    process.exit(0);
  }

  // Add mode
  if (addIdx > -1) {
    const type = args[addIdx + 1]?.toUpperCase();
    const host = args[addIdx + 2];
    const value = args[addIdx + 3];

    if (!type || !host || !value) {
      console.error("Error: --add requires TYPE HOST VALUE");
      console.error("Example: --add A @ 1.2.3.4");
      process.exit(1);
    }

    // Add new record to existing
    records.push({
      HostName: host,
      RecordType: type,
      Address: value,
      TTL: ttl,
      MXPref: type === "MX" ? priority : "10",
    });

    console.log(`\n➕ Adding ${type} record: ${host} → ${value}`);
  }

  // Delete mode
  if (deleteIdx > -1) {
    const type = args[deleteIdx + 1]?.toUpperCase();
    const host = args[deleteIdx + 2];

    if (!type || !host) {
      console.error("Error: --delete requires TYPE HOST");
      console.error("Example: --delete A @");
      process.exit(1);
    }

    const originalCount = records.length;
    records = records.filter(
      (r) => !(r.Type === type && (r.Name === host || r.HostName === host))
    );

    if (records.length === originalCount) {
      console.error(`No ${type} record found for host '${host}'`);
      process.exit(1);
    }

    console.log(`\n➖ Deleting ${type} record for ${host}`);
  }

  // Build params for setHosts
  const params = {
    SLD: sld,
    TLD: tld,
  };

  records.forEach((r, i) => {
    const idx = i + 1;
    params[`HostName${idx}`] = r.HostName || r.Name || "@";
    params[`RecordType${idx}`] = r.RecordType || r.Type;
    params[`Address${idx}`] = r.Address;
    params[`TTL${idx}`] = r.TTL || "1800";
    if ((r.RecordType || r.Type) === "MX") {
      params[`MXPref${idx}`] = r.MXPref || "10";
    }
  });

  const xml = await apiCall("namecheap.domains.dns.setHosts", params);

  if (xml.includes('IsSuccess="true"')) {
    console.log(`✅ DNS records updated successfully!`);
    console.log(`\nNote: DNS changes may take up to 48 hours to propagate.`);
  } else {
    console.log(`⚠️  Unexpected response. Check your Namecheap dashboard.`);
  }
} catch (err) {
  console.error(`\n❌ Error: ${err.message}`);
  process.exit(1);
}
