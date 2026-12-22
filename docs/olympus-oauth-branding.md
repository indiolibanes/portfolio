# Olympus OAuth brand and disclosure review

This proposal supplies public, login-free informational pages on the existing
verified portfolio domain. It does not publish a workspace, modify Olympus
routing or change OAuth project settings.

## Recommended consent-screen fields

| Field | Value (after the public deployment and HTTP verification) |
| --- | --- |
| App name | Olympus by Horologiarius |
| App home page | https://indiolibanes.dev/olympus/about/ |
| Privacy policy | https://indiolibanes.dev/olympus/privacy/ |
| Terms of service | https://indiolibanes.dev/olympus/terms/ |
| Authorized domain | indiolibanes.dev |
| Scrinium Web JavaScript origin | https://olympus.indiolibanes.dev |
| Scrinium Drive scope | https://www.googleapis.com/auth/drive.file |

Use the existing public portfolio contact address as the privacy contact,
subject to owner confirmation that the mailbox is operational. Select an
eligible support email already available in the Google Auth Platform. Do not
invent a contact or a verified Google account.

The existing Scrinium icon is not an Olympus umbrella mark. Approve the
umbrella brand and logo before uploading a new logo or submitting branding for
review. The name and artwork submitted to Google should match the public home
page. No new logo has been designated by this change.

The three static pages intentionally live below /olympus/about/, /privacy/ and
/terms/. The /olympus/ root is reserved by the existing portfolio CI contract
for a separate rehearsal. The information pages are publicly reachable and
do not require authentication; noindex is a discovery preference, not an
access restriction. No changes to the protected workspace hosts, Private,
Share or the redirect rules are required.

## Review and admission gates

- Owner reviews and approves the privacy/terms text (including actual
  provider retention, contact availability and data flows for every client in
  the affected Google Cloud project). The terms and policy are proposed
  wording, not a legal review.
- Identify every OAuth client and its active origins, exact callback URLs,
  and scopes in the Google Auth Platform. Retain legacy authorized origins and
  domains until no active client uses them. Only the public project branding
  is shared; preserve separate client IDs, per-module authorization, and
  environment trust boundaries. Do not migrate accounts or broad scopes into
  Scrinium. Its token model uses the existing Google Identity Services
  JavaScript origin, not an invented server-side callback.
- Approve and publish the three public pages through the ordinary portfolio
  release workflow; confirm HTTP success without login, logo/name
  consistency, correct legal links and privacy disclosure in the application.
  Add the public policy and terms links to affected app interfaces separately,
  without changing the protected engine.
- Verify ownership of indiolibanes.dev in Search Console under the appropriate
  administrator account. Confirm the existing Google project/client inventory
  and Google's verification requirements before changing audience or status.
  The Google OAuth testing project and production project should remain
  separate where applicable. Do not publish a QA project as a shortcut or
  remove application access controls.
- In production, Google's external testing seven-day authorization/refresh
  token limit no longer applies; that does not lengthen the Scrinium Web
  temporary access token nor implement refresh. Persisting credentials is a
  separate design and security decision. Do not implement it here.
- If verification is required, submit only accurate information matching the
  deployed behavior and approved brand.

References:
- [Branding](https://support.google.com/cloud/answer/15549049)
- [App homepage requirements](https://support.google.com/cloud/answer/13807376)
- [Audience](https://support.google.com/cloud/answer/15549945)
- [Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)
- [OAuth credential expiration](https://developers.google.com/identity/protocols/oauth2#expiration)
- [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy)
