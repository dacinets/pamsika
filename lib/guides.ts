/** Short phone-screen guides filmed on the real site with made-up people. Files live in public/media/guides/. */
export type Guide={slug:string;title:string;audience:string;description:string;src:string;poster:string;duration:string;isoDuration:string;steps:string[];transcript:string};
export const GUIDES_UPLOADED='2026-12-30';
export const guides:Guide[]=[
  {
   "slug": "creator-sign-up",
   "title": "How to join as a creator",
   "audience": "For creators",
   "description": "Sign up, turn on two-step sign-in, confirm your email, build your creator page and send your first work for review.",
   "src": "/media/guides/creator-sign-up.mp4",
   "poster": "/media/guides/creator-sign-up-poster.webp",
   "duration": "2:18",
   "isoDuration": "PT2M18S",
   "steps": [
    "Your details",
    "Two-step sign-in",
    "Recovery codes",
    "Confirm your email",
    "Your creator page",
    "Show your work",
    "You’re live",
    "Coming back later"
   ],
   "transcript": "Here's how to join Pamsika as a creator, step by step. Go to pamsika.com and tap Join free. Choose A creator. Type your name and email. Make a password of 12 or more characters. Read and accept the terms. Tap Create a free account. Next, protect your account. Install a free authenticator app, like Google or Microsoft Authenticator. Tap Add to my authenticator app. Your app now shows a 6-digit code. Type the code here. It changes every thirty seconds. Tap Turn on two-step sign-in. Save your ten recovery codes. Each one lets you in once if you lose your phone. Download them, or write them down. Tick the box, then go to your account. You’re in! Now confirm your email. Open the email from Pamsika and tap the button. Email confirmed. Open Your creator page. Choose your page address. Say what you do, in one line. Add where you work. Pick up to four disciplines. Tell clients about your work. Leave out phone numbers and emails: clients reach you on Pamsika. Add links to work you’ve shared elsewhere. Tap Save profile. Add a clear photo of yourself. Now add your best work. Give it a title and say who it was for. Confirm the work is yours to show. Tap Send for review. We check every piece, usually within a day. Once it’s approved, your page is live, and organisations can invite you to briefs. Next time, sign in with your password… …and the code from your app. Update your page any time. Change your password or add a passkey in Security. Your work, seen. Join free at pamsika.com."
  },
  {
   "slug": "business-sign-up",
   "title": "How to sign up as a business",
   "audience": "For businesses",
   "description": "Create a free organisation account, protect it, fill in your business details and logo, post your first brief and compare proposals.",
   "src": "/media/guides/business-sign-up.mp4",
   "poster": "/media/guides/business-sign-up-poster.webp",
   "duration": "2:32",
   "isoDuration": "PT2M32S",
   "steps": [
    "Your details",
    "Two-step sign-in",
    "Recovery codes",
    "Confirm your email",
    "Your business details",
    "Post your first brief",
    "Compare proposals",
    "Coming back later"
   ],
   "transcript": "Here's how to set up your business on Pamsika, and post your first brief. Go to pamsika.com and tap Join free. Choose An organisation. Type your name and work email. Make a password of 12 or more characters. Read and accept the terms. Tap Create a free account. Next, protect your business account. Install a free authenticator app, like Google or Microsoft Authenticator. Tap Add to my authenticator app. Your app now shows a 6-digit code. Type the code here. It changes every thirty seconds. Tap Turn on two-step sign-in. Save your ten recovery codes, and keep them somewhere safe. Download them, or write them down. Tick the box, then go to your account. You’re in! Now confirm your email. You need this before you post a brief. Open the email from Pamsika and tap the button. Email confirmed. Open Your business. Add your business name. Creators see it instead of your own. Choose what kind of business you are. Say what you do in a few lines. Leave out phone numbers and emails: creators reply on Pamsika. Tap Save business details. Now add your logo. This is how creators see you, on every brief you post. Go to Briefs and contracts and tap Post a brief. Name the brief clearly. Choose the kind of creator you need. Your business name is already filled in. Say what you need and when. Set a budget in kwacha, or leave it empty to ask for prices. Tap Post the brief. Pamsika gives each new brief a quick check, and emails you as soon as it’s live. Approved! Open the email and tap the button. Your brief is live on the open briefs board, with your logo and details. Creators send you proposals, and we email you when one arrives. Read each one and open their creator page. Next time, sign in with your password… …and the code from your app. Update your business details any time. Change your password or add a passkey in Security. Find the right creator. Join free at pamsika.com."
  },
  {
   "slug": "find-a-brief",
   "title": "How to find a brief and send a proposal",
   "audience": "For creators",
   "description": "Browse open briefs, read one, send a proposal and reply to the business in Messages.",
   "src": "/media/guides/find-a-brief.mp4",
   "poster": "/media/guides/find-a-brief-poster.webp",
   "duration": "0:51",
   "isoDuration": "PT0M51S",
   "steps": [
    "Find a brief",
    "Read the brief",
    "Write your proposal",
    "Talk on Pamsika",
    "Get hired"
   ],
   "transcript": "Here's how to find a brief on Pamsika, and send your proposal. Open briefs are listed at pamsika.com/briefs. Look for work in your discipline. Tap a brief to read it. Read what they need, the budget and the deadline. Tap Send a proposal. Say how you would take on the brief, and mention similar work you’ve done. Set your price and how many days you need. Tap Send proposal. Replies arrive in Messages, and we email you when there is a new one. Answer questions here. Keep contact details and payment on Pamsika, so you’re protected. When they hire you, the contract appears right here, and you can start the work. Your next client is posting now. Find open briefs at pamsika.com."
  }
];
export const guide=(slug:string)=>guides.find(g=>g.slug===slug)!;
