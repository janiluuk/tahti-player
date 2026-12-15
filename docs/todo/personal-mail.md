# Personal username@tahti.live mail for artists and board members

**Status:** partial

Artists with a channel and board members can activate `username@tahti.live`
and read, reply to and write mail in Studio → Mail.

## Design

- **Mailboxes** live on the vimage6 docker-mailserver. A provisioning
  service there (`~/infra/mail/provisioner`, LAN only, bearer token) adds
  the account to `config/postfix-accounts.cf` with a random password and a
  quota; the mailserver's change watcher creates the mailbox.
- **Reading** logs in as the mailbox with a password the API generated and
  keeps AES-GCM encrypted (`User.personalMailPassEnc`); users never see it.
  No Dovecot master login. IMAP from vimage goes to 192.168.2.105 with the
  certificate checked as mail.tahti.live (as Admin → Mail does).
- **Sending** goes through the API's SMTP (Mailgun) from
  `username@tahti.live`, with a copy appended to Sent.
- **Eligible:** an ARTIST with a channel, or a board member. Usernames that
  are public aliases or reserved words cannot be activated.

## Steps

- [x] tahti-org #1277: `User.personalMailAt/PassEnc`, `/api/me/mail`,
      provisioner in `infra/mail-provisioner/`, config + compose vars
- [x] tahti-web: Studio → Mail, mock, i18n, Help, member-benefit docs
- [ ] vimage6: install the provisioner (systemd, env with token + vimage IP)
      — needs the user's go-ahead (mailserver change)
- [ ] prod `stack.env`: `PERSONAL_MAIL_PROVISION_URL` + token, recreate api
- [ ] end-to-end check with a test account; deleting a test mailbox needs
      the owner's go-ahead
