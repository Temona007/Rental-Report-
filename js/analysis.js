/**
 * Rule-based rental analysis. Always returns structured + HTML (no throws to UI).
 */
(function () {
  const DEMO = window.RENTALIQ_DEMO;

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function normalizeUrl(url) {
    try {
      const u = new URL(url.trim());
      return u.href.toLowerCase();
    } catch {
      return String(url || "").toLowerCase();
    }
  }

  function findListing(urlNorm) {
    if (!DEMO || !DEMO.listings) return null;
    const path = urlNorm.replace(/^https?:\/\//, "");
    for (const L of DEMO.listings) {
      const ok = L.match.every((m) => path.includes(m.toLowerCase()));
      if (ok) return L;
    }
    return null;
  }

  function syntheticFromUrl(urlNorm) {
    const h = hashString(urlNorm);
    const beds = 1 + (h % 3);
    const base = 1800 + (h % 2200);
    const rent = base + beds * 350;
    const hoods = ["Midtown", "Williamsburg", "Astoria", "Bushwick", "UES", "Chelsea"];
    return {
      id: "synthetic-" + (h % 100000),
      match: [],
      sourceA: {
        label: "Listing feed (estimated)",
        rent,
        beds,
        baths: beds === 1 ? 1 : 1 + (h % 2),
        sqft: 550 + (h % 700),
        listedDays: 5 + (h % 40),
        petPolicy: h % 2 ? "Unknown — confirm with landlord" : "Pets negotiable",
        neighborhood: hoods[h % hoods.length],
      },
      sourceB: {
        label: "Market rollups (estimated)",
        medianRent1br: Math.round(rent * 0.85),
        medianRent2br: Math.round(rent * 1.08),
        yoyChangePct: Number(((h % 80) / 10 - 2).toFixed(1)),
        crimeIndex: h % 3 === 0 ? "Near borough avg" : "Lower than borough avg",
        transitScore: 70 + (h % 28),
      },
      isFallback: true,
    };
  }

  function scoreDeal(listing) {
    const a = listing.sourceA;
    const b = listing.sourceB;
    const rent = a.rent;
    const target = a.beds >= 2 ? b.medianRent2br : b.medianRent1br;
    const delta = rent - target;
    let score = 72;
    if (delta < -150) score += 12;
    else if (delta > 400) score -= 18;
    else if (delta > 200) score -= 8;
    if (a.listedDays > 30) score += 5;
    if (b.yoyChangePct > 6) score -= 6;
    score = Math.max(38, Math.min(96, Math.round(score)));
    const band =
      score >= 78 ? "Favorable" : score >= 62 ? "Neutral" : "Caution";
    return { score, band, deltaVsMedian: delta, target };
  }

  function buildSignals(listing, deal) {
    const a = listing.sourceA;
    const signals = [];
    if (deal.deltaVsMedian < 0) {
      signals.push(`Asking is below simulated median for ${a.beds}-bed (~$${deal.target.toLocaleString()}).`);
    } else if (deal.deltaVsMedian > 250) {
      signals.push(`Asking sits above simulated ${a.beds}-bed median — negotiate or wait.`);
    } else {
      signals.push(`Asking is near simulated ${a.beds}-bed median for this market.`);
    }
    if (a.listedDays > 21) {
      signals.push(`Listed ${a.listedDays} days — room to ask for concessions.`);
    } else {
      signals.push(`Fresh listing — move quickly if you like the fit.`);
    }
    signals.push(`Transit score ${listing.sourceB.transitScore}/100 (simulated).`);
    return signals.slice(0, 4);
  }

  function htmlPreview(listing, deal, signals) {
    const a = listing.sourceA;
    const b = listing.sourceB;
    const fb = listing.isFallback
      ? '<span class="badge">Estimated · URL not in demo set</span>'
      : '<span class="badge">Preview · partial data</span>';
    const hidden = '<div class="blur">Full neighborhood &amp; comps locked</div>';
    return `
      ${fb}
      <h3>${a.neighborhood} rental snapshot</h3>
      <div class="grid">
        <div class="stat"><strong>${deal.score}/100</strong> Deal score</div>
        <div class="stat"><strong>${deal.band}</strong> Verdict</div>
        <div class="stat"><strong>$${a.rent.toLocaleString()}</strong> Ask / mo</div>
      </div>
      <h3>Top signals</h3>
      <ul>${signals.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
      <h3>What’s next</h3>
      ${hidden}
    `;
  }

  function htmlFull(listing, deal, signals) {
    const a = listing.sourceA;
    const b = listing.sourceB;
    const fb = listing.isFallback
      ? '<span class="badge">Full report · estimated inputs</span>'
      : '<span class="badge">Full report</span>';
    return `
      ${fb}
      <h3>Executive summary</h3>
      <p class="muted" style="color:#98a2b3;margin-top:0">${escapeHtml(
        `${a.neighborhood}: ${deal.band} deal (${deal.score}/100). Compare ask $${a.rent.toLocaleString()} vs simulated ${a.beds}-bed median ~$${deal.target.toLocaleString()}.`
      )}</p>
      <div class="grid">
        <div class="stat"><strong>$${a.rent.toLocaleString()}</strong> Monthly ask</div>
        <div class="stat"><strong>${a.beds} bd / ${a.baths} ba</strong> Layout</div>
        <div class="stat"><strong>${a.sqft.toLocaleString()}</strong> Sq ft (sim.)</div>
        <div class="stat"><strong>${a.listedDays} days</strong> On market</div>
        <div class="stat"><strong>${b.transitScore}</strong> Transit score</div>
        <div class="stat"><strong>${b.yoyChangePct}%</strong> YoY rent chg (sim.)</div>
      </div>
      <h3>Market context (simulated)</h3>
      <ul>
        <li>Median 1BR ~ $${b.medianRent1br.toLocaleString()} · 2BR ~ $${b.medianRent2br.toLocaleString()}</li>
        <li>Crime index: ${escapeHtml(b.crimeIndex)}</li>
        <li>Pet policy: ${escapeHtml(a.petPolicy)}</li>
      </ul>
      <h3>Rule-based checklist</h3>
      <ul>
        ${signals.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
        <li>Budget 35–45% of net income on rent? Adjust if needed.</li>
        <li>Confirm building fees, heat, and lease break terms in writing.</li>
      </ul>
    `;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  window.RentalIQAnalysis = {
    analyze(url) {
      const urlNorm = normalizeUrl(url);
      let listing = findListing(urlNorm);
      if (!listing) listing = syntheticFromUrl(urlNorm);
      const deal = scoreDeal(listing);
      const signals = buildSignals(listing, deal);
      return {
        url: urlNorm,
        listing,
        deal,
        signals,
        previewHtml: htmlPreview(listing, deal, signals.slice(0, 3)),
        fullHtml: htmlFull(listing, deal, signals),
      };
    },
  };
})();
