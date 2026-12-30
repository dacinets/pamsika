import type {Metadata} from 'next';
import {LegalPage,type LegalSection} from '@/components/legal/LegalPage';
import {pageMetadata} from '@/lib/site';

export const metadata:Metadata={...pageMetadata('Terms of use','The terms for using Pamsika and Creative Market, including the creator agreement and the rule on keeping work and payment on Pamsika.','/legal/terms'),robots:{index:false,follow:true}};

const sections:LegalSection[]=[
 {id:'who',title:'Who we are',body:<>
  <p>Pamsika (“Pamsika”, “we”, “us”) is a creative studio and marketplace run by <b>[legal entity name, registration number and registered address in Malawi]</b>. You can reach us at <a href="mailto:hello@pamsika.com">hello@pamsika.com</a>.</p>
  <p>These terms apply when you use pamsika.com, create an account, or use Creative Market. By creating an account you agree to them. If you use Pamsika for an organisation, you confirm you can agree for it.</p></>},
 {id:'accounts',title:'Your account',body:<>
  <ul>
   <li>You must be at least 18 years old <b>[confirm the age the lawyer wants]</b> and give your real name or your organisation’s real name.</li>
   <li>Every account uses two-step sign-in: your password and an authenticator app or passkey. Keep your recovery codes safe. We will never ask for your password or a sign-in code.</li>
   <li>One person, one account. Do not share your account or let anyone else use it.</li>
   <li>Tell us straight away at <a href="mailto:hello@pamsika.com">hello@pamsika.com</a> if you think someone else has used your account.</li>
  </ul></>},
 {id:'market',title:'How Creative Market works',body:<>
  <p>Organisations post briefs. Creators send proposals. When both sides agree, the client offers a contract on Pamsika and the creator accepts it. The contract records the scope, the price and the due date.</p>
  <p>The contract for the work is between the client and the creator. Pamsika provides the place to meet, the messages, the contract record and, once switched on, payment handling. We are not the employer of any creator and we do not guarantee the quality of any work or the conduct of any member. <b>[Lawyer: confirm Pamsika’s role, especially once Pamsika holds client money.]</b></p>
  <p>We check work samples before they are shown publicly, and we may refuse or remove a sample, a brief or a profile that breaks these terms.</p></>},
 {id:'fees',title:'Fees',body:<>
  <p>Creative Market is free for creators and organisations right now.</p>
  <p>We plan to charge a fee in future. Before any fee starts we will give at least <b>[30]</b> days’ notice by email and on this page. A fee will only apply to contracts offered after it starts, never to a contract already agreed.</p></>},
 {id:'stay',title:'Keep work and payment on Pamsika',body:<>
  <p className="legal-callout"><b>The short version:</b> if you met through Pamsika, agree and pay for the work through Pamsika. Do not swap phone numbers, emails or chat links to take the brief elsewhere.</p>
  <p>Pamsika only works if both sides can trust that a deal made here stays here. So, for <b>[12 months]</b> after a client and a creator first connect on Pamsika (through a brief, a proposal or a message), both agree not to:</p>
  <ul>
   <li>share contact details (phone numbers, email addresses, social media or chat-app handles, or links to them) before a contract is accepted;</li>
   <li>ask for, offer or accept work or payment outside Pamsika for work that started on Pamsika, or for similar work with the same person or organisation;</li>
   <li>suggest leaving Pamsika to avoid fees, or pay or ask to be paid in a way the contract does not show.</li>
  </ul>
  <p><b>[Lawyer: decide whether to offer a paid way to move a relationship off Pamsika, as some marketplaces do, and the right length of this period under Malawian law.]</b></p>
  <h3>While Pamsika payments are switched off</h3>
  <p>Until we switch payments on, the client pays the creator directly, using the payout details the creator adds to the contract when accepting it, and then records the payment in the contract. That is allowed and is not a breach of this section. Payment details belong in the contract, not in messages.</p>
  <h3>How we check</h3>
  <p>To protect members, our systems scan messages, proposals, briefs and profiles for contact details and for talk of moving work or payment off Pamsika. Contact details in messages are hidden automatically. Members can report a message. Signals and reports can open a case for review. The original message is kept for that review. See the <a href="/legal/privacy/">privacy policy</a> for details.</p></>},
 {id:'enforcement',title:'Warnings, suspensions and bans',body:<>
  <p>A person at Pamsika reviews every case. Our systems never ban anyone on their own. After a review we may close the case, warn you, suspend your account or close it. We email you the reason.</p>
  <ul>
   <li><b>Suspended:</b> you can sign in and read your account but cannot message, propose, post or accept contracts.</li>
   <li><b>Closed (banned):</b> you are signed out everywhere and cannot sign in. Your public profile and samples are removed.</li>
  </ul>
  <p>If you think we got it wrong, reply to the email within 30 days and a different person will look again where possible. Breaking the rule on keeping work on Pamsika more than once, or taking payment for work you do not deliver, usually leads to the account being closed.</p></>},
 {id:'creators',title:'Creator agreement',body:<>
  <p>This section applies to everyone with a creator page.</p>
  <h3>Your samples</h3>
  <ul>
   <li>Only upload work you made, or had a real part in making, and say what your part was if it was a team effort.</li>
   <li>You confirm you have the right to show it, including permission from the client where a contract requires it, and from any person who can be recognised in it.</li>
   <li>You keep the copyright. You give Pamsika a non-exclusive, worldwide, royalty-free licence to host, resize and show your samples and profile on pamsika.com and in Pamsika’s own promotion of Creative Market, for as long as they are on your page and for a reasonable time after you remove them (for example, printed material already made). <b>[Lawyer: confirm scope and duration.]</b></li>
   <li>We remove location data and other hidden information from images when you upload them.</li>
  </ul>
  <h3>Your proposals and contracts</h3>
  <ul>
   <li>Describe your experience honestly. Do not use other people’s work, names or reviews.</li>
   <li>Only accept a contract you can deliver on time. If something changes, tell the client in Pamsika messages as soon as you can.</li>
   <li>Keep anything the client shares with you confidential, and use it only for their brief.</li>
  </ul></>},
 {id:'contracts',title:'Contracts between clients and creators',body:<>
  <ul>
   <li>The contract on Pamsika is the agreed scope. Changes should be agreed in Pamsika messages, or by ending the contract and offering a new one.</li>
   <li>Unless the contract says otherwise, the rights the client needs to use the delivered work for the purpose described pass to the client once the creator has been paid in full. The creator may show the work in their portfolio unless the contract says it is confidential. <b>[Lawyer: confirm the default rights position.]</b></li>
   <li>The client reviews the delivery and closes the contract when satisfied, and may leave a rating and a review. Reviews must be honest and about the work.</li>
   <li>If you disagree, try to sort it out in messages first. You can ask us to look at the conversation, but while payments are off we cannot recover money paid directly between you.</li>
  </ul></>},
 {id:'payments',title:'Payments through Pamsika',body:<>
  <p>Payments through Pamsika are <b>not switched on yet</b>. When they are, this section will apply to new contracts and we will tell members first.</p>
  <ul>
   <li>The client pays the contract amount to Pamsika through our payment provider (for example Airtel Money, TNM Mpamba or a card).</li>
   <li>Pamsika holds the money and pays it to the creator, less any fee, once the client closes the contract.</li>
   <li>If a funded contract is ended before the work is delivered, we review it and refund the client or pay the creator for work done, as the evidence shows.</li>
  </ul>
  <p><b>[Lawyer: holding client money may need a licensed payment partner or a Reserve Bank of Malawi authorisation. Confirm before switching on, and add refund and chargeback terms.]</b></p></>},
 {id:'conduct',title:'Things you must not do',body:<>
  <ul>
   <li>Post anything unlawful, hateful, sexually explicit, violent, or that harms children.</li>
   <li>Pretend to be someone else, or post fake briefs, fake proposals or fake reviews.</li>
   <li>Send spam, collect other members’ details, or use automated tools to scrape Pamsika.</li>
   <li>Try to break or get around our security, two-step sign-in, scanning or rate limits.</li>
   <li>Upload files that contain malware, or that are not what they claim to be.</li>
  </ul></>},
 {id:'liability',title:'Our responsibility to you',body:<>
  <p>We work hard to keep Pamsika available and safe, but we provide it “as it is”. We are not responsible for what members say or deliver, for payments made directly between members, or for losses we could not reasonably have foreseen.</p>
  <p>Where the law allows, our total responsibility to you for any claim is limited to <b>[the fees you paid Pamsika in the 12 months before the claim, or MWK 50,000 if you paid none]</b>. Nothing in these terms limits responsibility that cannot be limited under Malawian law, including for fraud. <b>[Lawyer: review against the Consumer Protection Act and Electronic Transactions and Cyber Security Act.]</b></p></>},
 {id:'ending',title:'Closing your account',body:<>
  <p>You can ask us to close your account at any time by emailing <a href="mailto:hello@pamsika.com">hello@pamsika.com</a> from your account’s email address. Finish or end any open contracts first. We keep some records after closing, as the privacy policy explains.</p></>},
 {id:'law',title:'Law and changes',body:<>
  <p>These terms are governed by the laws of Malawi, and the courts of Malawi <b>[in Lilongwe]</b> handle any dispute.</p>
  <p>We may update these terms. If a change matters, we will email you and show it here at least <b>[14]</b> days before it applies. Each version has a date at the top, and we record which version you agreed to.</p></>},
];

export default function Terms(){return <LegalPage title="Terms of use" intro="The rules for using Pamsika and Creative Market, written to be read. They include the creator agreement and the rule on keeping work and payment on Pamsika." version="2026-12 draft" sections={sections}/>}
