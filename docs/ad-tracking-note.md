# Ad tracking: two small fixes

Written for: the Ella Baché ad team (Google Ads and Meta Ads).
From: the analytics dashboard, 10 Dec 2026.

The dashboard now shows each ad campaign's spend next to the sales Google Analytics gives it.
Two tracking gaps make some of those sales impossible to link to a campaign.

## 1. Google Ads: sales with no campaign name

- **What we see:** since November 2026, Google Analytics records Google Ads sales with the campaign
  "(not set)". 10 Nov – 9 Dec 2026: **$21,007** (same dates last year: $354).
- **Likely cause:** auto-tagging (the `gclid` on ad links) is off or stripped, or the Google Ads ↔
  Google Analytics link has changed.
- **Please check:**
  1. Google Ads → Admin → Account settings → Auto-tagging is **on**.
  2. Google Analytics → Admin → Product links → Google Ads links: the account is linked.
  3. No landing page redirect drops the `?gclid=` part of the link.

## 2. Meta Ads: campaign names in links

- **What we see:** Meta's links give Google Analytics campaign names in many styles
  ("dpa-alwayson", the full name, an ID). The dashboard can only match them by campaign type
  (DPA, ASC, Traffic …), so sales are shared between campaigns of the same type by spend.
- **Please change:** in each ad's URL parameters, set `utm_campaign={{campaign.name}}`
  (Meta fills in the campaign's own name automatically). Keep `utm_source` and `utm_medium`
  as they are now, so the traffic stays in the same channel in Google Analytics.

After both changes, each sale can be linked to its exact campaign, with no estimates.
