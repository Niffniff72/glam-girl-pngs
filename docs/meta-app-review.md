# Meta App Review: copy-and-paste sheet (Glam DM Engine)

Use this when Meta asks "How will your app use this permission?" Paste the matching block.
Request **Advanced Access** only for the items listed here. Skip everything else (ads,
content publishing, Human Agent, and so on): asking for more slows the review down.

---

## Before you submit (checklist)

1. **Business verification** for *Glam Girl PNGs* (Meta Business Settings → Security Center / Business info).
2. **App icon**: App settings → Basic → upload a 1024×1024 image (your logo works).
3. **Privacy Policy URL**: https://glam-girl-pngs.netlify.app/privacy.html (already saved)
4. **Terms URL**: https://glam-girl-pngs.netlify.app/terms.html (already saved)
5. **Screen recording**, made with the script at the bottom of this sheet.

---

## Permission: instagram_manage_comments

Glam DM Engine is used only by our own business account (@digitalgal671). When someone
comments a specific keyword (for example "GLAM") on one of our posts, our server receives
the comment through the Instagram comments webhook. It then (1) posts a short public reply
under that comment ("Sent! Check your DMs") and (2) sends the commenter one private reply
with the free download or product link they asked for. We read only comments on our own
posts and only act on comments that contain one of our keywords. Comment data is used only
to send the requested link and to make sure each person is messaged once.

## Permission: instagram_manage_messages

After someone comments a keyword, we send them one private reply DM with a "Send me the link"
button. When they tap the button or reply, we continue that same conversation to deliver
what they asked for: we confirm they follow us, ask for their email if the freebie needs one,
and then send the link. We message only people who started the interaction by commenting a
keyword or messaging us. We never send unsolicited or bulk messages.

## Permission: instagram_basic

Needed to read our own Instagram business account ID and username, so the app knows which
account it is replying from and can tell our own comments apart from customer comments.

## Feature: Business Asset User Profile Access

Some freebies are for followers only. When a person taps "I followed", we look up the
is_user_follow_business field for that one person, who is already in a conversation with us,
to confirm they follow @digitalgal671 before sending the link. We also read their username
to personalize the message. We do not store profile data beyond the username, the follow
status at that moment, and the scoped ID we need to avoid messaging someone twice.

## Permission: pages_show_list

Our Instagram business account is connected to our Facebook Page "Digital Gal Vault".
This permission lets the app find the Page linked to our Instagram account so Instagram
webhooks and messaging work. We only use our own Page.

## Permission: pages_read_engagement

Required by Meta alongside the Instagram messaging and comment permissions for an Instagram
account connected to a Facebook Page. We use it only to read basic details of our own Page
("Digital Gal Vault") linked to @digitalgal671.

## Permission: pages_manage_metadata

Used once to subscribe our own Page / Instagram account to the app's webhooks, so Meta
delivers comment and message events for @digitalgal671 to our server.

---

## Notes for the reviewer (paste in the "testing instructions" box)

This app is an internal tool for one business, Glam Girl PNGs, Instagram account @digitalgal671.
It has no public login. To see it work:
1. From any Instagram account, comment the word DMTEST on any post of @digitalgal671.
2. Within a minute you get a public reply under the comment and a DM with a "Send me the link" button.
3. Tap the button. If you don't follow @digitalgal671, you're asked to follow and then tap "I followed".
4. Type an email address when asked. You then receive a link to a free PNG download.
Each person is messaged once per post. Emails go only to our own mailing list (Brevo).

---

## Screen recording script (about 2 minutes, phone screen recording is fine)

Turn on iPhone Screen Recording (Control Center → ⏺). Use a second account to comment.

1. Show the Glam DM Engine app in Meta for Developers (dashboard, app name visible). 5 seconds.
2. Open Instagram on the second account and go to a @digitalgal671 post.
3. Comment **DMTEST**. Pause so the comment is visible.
4. Refresh: show the public reply "Sent! Check your DMs" under the comment.
5. Open DMs: show "Heyyy gorgeous! 🩷 …" with the **Send me the link** button. Tap it.
6. If not following: show the follow message, follow @digitalgal671, tap **I followed**.
7. Show the email question, type an email, and send.
8. Show the final message with the **Get my freebie ✨** button. Tap it and show the PNG opening.
9. (Optional) Open Brevo → Contacts and show the email was added.

Upload the same video for each permission that asks for one.
