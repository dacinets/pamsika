import type {Metadata} from 'next';
import {LegalPage,type LegalSection} from '@/components/legal/LegalPage';
import {pageMetadata} from '@/lib/site';

export const metadata:Metadata={...pageMetadata('Privacy policy','What Pamsika collects, why, who it is shared with, how long it is kept and how to use your rights.','/legal/privacy'),robots:{index:false,follow:true}};

const sections:LegalSection[]=[
 {id:'who',title:'Who is responsible',body:<>
  <p><b>[Legal entity name and registered address]</b> decides how your information is used on pamsika.com. For anything about your data, email <a href="mailto:privacy@pamsika.com">privacy@pamsika.com</a> <b>[or hello@pamsika.com until that mailbox exists]</b>.</p>
  <p>We follow the Data Protection Act, 2024 of Malawi. <b>[Lawyer: confirm registration with the data protection authority and whether a data protection officer must be named.]</b></p></>},
 {id:'collect',title:'What we collect',body:<>
  <table><thead><tr><th>What</th><th>Examples</th></tr></thead><tbody>
   <tr><td>Account</td><td>Name, email, a hashed password (we cannot read it), whether you are a creator or an organisation, the version of the terms you agreed to.</td></tr>
   <tr><td>Sign-in security</td><td>Your authenticator secret (encrypted), passkey public keys, hashed recovery codes, a device marker so we can warn you about new sign-ins, and sign-in times.</td></tr>
   <tr><td>Creator page</td><td>Handle, headline, bio, location, disciplines, links, photo and work samples. Images are re-saved when uploaded, which removes location data and other hidden details.</td></tr>
   <tr><td>Creative Market</td><td>Briefs, proposals, messages, contracts, payout details you add to a contract, ratings and reviews.</td></tr>
   <tr><td>Trust and safety</td><td>The original text of any message where we hid contact details, risk signals from our scanning, reports from members, and decisions on cases.</td></tr>
   <tr><td>Enquiries</td><td>What you send through the campaign, contact and creative-match forms.</td></tr>
   <tr><td>Site visits</td><td>Pages viewed and the referring site, without cookies. Your IP address is turned into a one-way code and is not stored. We skip this if your browser sends “Do Not Track”.</td></tr>
   <tr><td>Payments (once switched on)</td><td>Payment references and amounts from our payment provider. We never see or store your card number or mobile money PIN.</td></tr>
  </tbody></table></>},
 {id:'why',title:'Why we use it',body:<>
  <ul>
   <li><b>To run your account and Creative Market</b>, as our agreement with you requires: signing you in, showing your page, delivering messages and keeping contract records.</li>
   <li><b>To keep members safe</b>, which is in everyone’s legitimate interest: two-step sign-in, new sign-in alerts, rate limits, and checking messages for contact details and attempts to move deals off Pamsika.</li>
   <li><b>To meet legal duties</b>, such as keeping payment records once payments are switched on.</li>
   <li><b>To improve the site</b>, using counts of page views that do not identify you.</li>
  </ul>
  <p>We do not sell your information and we do not use it for advertising.</p></>},
 {id:'scanning',title:'How message scanning works',body:<>
  <p>Our systems look for phone numbers, email addresses, chat-app links and phrases about paying or working outside Pamsika, in English and Chichewa. When they find contact details, they hide them from the other person and keep the original for review. Signals add up, and a member’s report opens a case.</p>
  <p>A person at Pamsika reviews every case before anything happens to an account. No decision about your account is made by an automated system alone.</p>
  <p>We may switch on an optional second check that sends the text of a high-risk message, without your name or email, to Anthropic’s Claude service for an opinion. It is <b>off</b>. If we switch it on we will update this policy first. <b>[Lawyer: confirm notice wording for this transfer.]</b></p></>},
 {id:'public',title:'What other people can see',body:<>
  <ul>
   <li><b>Anyone:</b> your creator page and approved samples, and open briefs (including the organisation name).</li>
   <li><b>The other side of a brief:</b> your messages and proposals, the contract and, for clients while payments are off, the payout details the creator adds.</li>
   <li><b>Pamsika staff:</b> what they need to review samples, cases and payments. Every admin action is logged.</li>
  </ul>
  <p>Your email address is never shown to other members.</p></>},
 {id:'sharing',title:'Who we share it with',body:<>
  <p>We use a small number of services to run Pamsika. They only handle your information to provide their service to us.</p>
  <table><thead><tr><th>Service</th><th>What for</th><th>Where</th></tr></thead><tbody>
   <tr><td>Bluehost</td><td>Hosting the site and database</td><td>United States</td></tr>
   <tr><td>Cloudflare</td><td>Security, speed and storing uploaded images (R2)</td><td>Global</td></tr>
   <tr><td>Brevo</td><td>Sending account emails</td><td>European Union</td></tr>
   <tr><td>PayChangu</td><td>Payments, only once switched on</td><td>Malawi</td></tr>
   <tr><td>Anthropic</td><td>Optional second check on flagged messages, currently off</td><td>United States</td></tr>
  </tbody></table>
  <p>Some of these services are outside Malawi. Where that happens we rely on their contractual protections. <b>[Lawyer: confirm the cross-border transfer basis under the Act.]</b> We also share information when the law requires it, or to protect members from fraud or harm.</p></>},
 {id:'cookies',title:'Cookies',body:<>
  <p>We use only the cookies the site needs. There are no advertising or tracking cookies.</p>
  <table><thead><tr><th>Cookie</th><th>Why</th><th>How long</th></tr></thead><tbody>
   <tr><td>__Host-pamsika</td><td>Keeps you signed in</td><td>Until you sign out or close the browser session</td></tr>
   <tr><td>pamsika_device</td><td>Recognises your device so we can warn you about sign-ins from new ones</td><td>About 13 months</td></tr>
   <tr><td>pm_in</td><td>Tells the page to show “Your account” instead of “Sign in”. It holds no personal information.</td><td>Until the browser closes</td></tr>
  </tbody></table>
  <p>Your light or dark theme choice is saved in your browser only, not sent to us.</p></>},
 {id:'keep',title:'How long we keep it',body:<>
  <ul>
   <li><b>Account and creator page:</b> while your account is open. After you close it, we delete or anonymise it within <b>[90]</b> days, except what is listed below.</li>
   <li><b>Contracts and payment records:</b> <b>[7 years]</b>, for tax and accounting.</li>
   <li><b>Trust cases and the messages behind them:</b> <b>[2 years]</b> after the case is decided, so repeat breaches can be recognised.</li>
   <li><b>Messages:</b> while either member’s account is open, and up to <b>[2 years]</b> after a brief ends.</li>
   <li><b>Security logs:</b> up to <b>[12 months]</b>.</li>
  </ul></>},
 {id:'rights',title:'Your rights',body:<>
  <p>You can ask to see the information we hold about you, correct it, delete it, receive a copy, or object to how we use it. You can change most of your details yourself in your account. For anything else, email <a href="mailto:privacy@pamsika.com">privacy@pamsika.com</a> from the address on your account. We reply within <b>[30]</b> days.</p>
  <p>If you are not happy with our answer, you can complain to the data protection authority in Malawi <b>[name and contact details to confirm]</b>.</p></>},
 {id:'security',title:'How we protect it',body:<>
  <p>Every account uses two-step sign-in. Admin accounts need a passkey. Passwords are hashed, authenticator secrets are encrypted, the site only works over HTTPS, and uploads are checked by their contents rather than their names. If a breach puts you at risk we will tell you and the authority as the law requires.</p></>},
 {id:'children',title:'Children',body:<p>Pamsika is not for anyone under 18 <b>[confirm]</b>. If we learn that a child has made an account, we close it.</p>},
 {id:'changes',title:'Changes to this policy',body:<p>If we change this policy in a way that matters, we will email you and show the change here before it applies. Each version has a date at the top.</p>},
];

export default function Privacy(){return <LegalPage title="Privacy policy" intro="What Pamsika collects, why, who it is shared with, how long it is kept and how to use your rights. Written plainly, so you can actually read it." version="2026-12 draft" sections={sections}/>}
