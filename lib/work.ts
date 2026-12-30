// Finished films. clientWork is commissioned client work; studioWork is Pamsika's own work. Unlike the concepts in campaigns.ts, both are real, finished projects.
export type ClientWork={slug:string;kind?:'client'|'studio';uploadDate?:string;briefTitle?:string;approachTitle?:string;cta?:{title:string;text:string};client:string;title:string;category:string;location:string;year:string;image:string;alt:string;description:string;
 film:{src:string;vertical:string;captions:string;poster:string;duration:string;
  /** Silent 1280x720 copy of the widescreen film for the looping previews: same picture, a third of the download. */
  preview:string};
 brief:string;challenges:{title:string;text:string}[];approach:{title:string;text:string}[];stills:{image:string;alt:string;caption:string}[];
 values:{value:string;how:string}[];services:string[];deliverables:string[];note:string};
const base='/media/work/belle-afrique';
export const clientWork:ClientWork[]=[
 {slug:'belle-afrique-laser',client:'Belle Afrique Private Wellness',title:'Tuned to you.',category:'Launch film',location:'Lilongwe',year:'2026',image:`${base}/poster`,alt:'A woman with deep brown skin gently touches her smooth shoulder in a warmly lit treatment room',
  description:'A launch film for Belle Afrique’s four-wavelength diode laser, made to explain an advanced treatment simply and win the trust of a discerning audience.',
  film:{src:`${base}/film-16x9.mp4`,preview:`${base}/film-preview.mp4`,vertical:`${base}/film-9x16.mp4`,captions:`${base}/captions.vtt`,poster:`${base}/poster-1672.webp`,duration:'1 min 37 s'},
  brief:'Belle Afrique Private Wellness brought advanced four-wavelength diode laser hair reduction to Lilongwe. They asked for a commercial that would introduce it to upscale professionals and expatriates in Malawi, bring their photographs to life with strong sound design and voice-over, and let their founder, Lee Billy Chisale, speak for the clinic herself.',
  challenges:[
   {title:'Numbers mean nothing to most people',text:'“755, 808, 940 and 1064 nanometres” is the clinic’s real advantage, but to someone without a skin-care background it is just a list of numbers.'},
   {title:'A sceptical, premium audience',text:'Professionals and expatriates have seen plenty of “laser hair removal” offers. They respond to expertise, privacy and honesty, not hype.'},
   {title:'Still photographs only',text:'The starting material was a set of photographs of the clinic and its equipment, with no film footage.'},
   {title:'Claims that must stay honest',text:'Laser treatment reduces hair rather than removing it for good, results vary, and every new client needs a consultation and a patch test first.'},
  ],
  approach:[
   {title:'One clear idea',text:'We built the film around the clinic’s own promise: four wavelengths, one individual treatment plan. The story is about light tuned to the person, not one setting for everyone.'},
   {title:'Science in plain language',text:'An animated cross-section of the skin shows how laser light reaches the pigment in the hair root and weakens it. Each wavelength is given an everyday meaning, from “fine hair near the surface” to “deepest reach, for darker skin tones”.'},
   {title:'Stills brought to life',text:'Slow camera moves, light and depth turn the clinic’s photographs into film. We wrote prompts for AI-generated scenes of the treatment, the consultation and the confidence it gives back, and graded everything to the same warm look so it cuts together.'},
   {title:'The founder, in her own words',text:'Lee Billy Chisale speaks for the clinic in her own voice: “We don’t treat everybody with the same setting. We assess, we test, and we design the treatment around your skin.”'},
   {title:'Sound designed for calm',text:'An original score, a tone for each wavelength and a warm narrator give the film the quiet, unhurried feel of the clinic itself. The music was composed for the film, so there are no licensing limits.'},
   {title:'Honest by design',text:'Every claim comes from Belle Afrique’s own copy. The film says “hair reduction”, notes that results vary, and makes the consultation and patch test part of the story rather than small print.'},
  ],
  stills:[
   {image:`${base}/treatment`,alt:'A gloved therapist glides a white laser handpiece along a client’s leg',caption:'The treatment, shown calmly and precisely.'},
   {image:`${base}/how-it-works`,alt:'Animated skin cross-section with a beam of light reaching a glowing hair root',caption:'How it works, in plain language.'},
   {image:`${base}/wavelengths`,alt:'Four beams at 755, 808, 940 and 1064 nanometres reaching different depths of the skin',caption:'Four wavelengths, each with an everyday meaning.'},
   {image:`${base}/founder`,alt:'Founder Lee Billy Chisale speaking in her treatment room',caption:'Lee Billy Chisale, speaking for her clinic.'},
   {image:`${base}/end-card`,alt:'Belle Afrique end card with booking details',caption:'A clear call to book, with every way to reach the clinic.'},
  ],
  values:[
   {value:'Helping Malawian businesses grow',how:'The film is built to get the clinic understood and to drive consultation bookings, not just to look good.'},
   {value:'Keeping local identity at the centre',how:'Malawian faces, darker skin tones and Belle Afrique’s own rooms in Lilongwe lead the film.'},
   {value:'Using AI with human purpose',how:'AI scenes set the mood, while the facts, the founder and the space are real.'},
   {value:'Sharing international work standards',how:'Cinema-grade pacing, typography and sound, delivered in widescreen and vertical.'},
  ],
  services:['Creative direction','Scriptwriting','Motion design','AI video direction','Voice-over','Original music and sound design','Editing'],
  deliverables:['1 min 37 s launch film (16:9)','Vertical cut for Instagram, TikTok and WhatsApp status (9:16)','Broadcast-quality masters'],
  note:'Laser hair reduction. Individual results vary. A consultation and patch test are required. The film includes AI-generated scenes.'},
];
const own='/media/work/pamsika-teaser';
/** Pamsika's own work: shown as studio work, never as a client commission. */
export const studioWork:ClientWork[]=[
 {slug:'pamsika-launch-teaser',kind:'studio',uploadDate:'2026-12-27',client:'Pamsika',title:'Ask around.',category:'Launch teaser',location:'Lilongwe',year:'2026',image:`${own}/poster`,alt:'Lines from businesses and creators across a map of the city snap straight into one glass hub labelled Pamsika Creative Market, under the headline One place. Every creator.',
  description:'An illustrated teaser for the Creative Market, made to get Malawi talking before launch: the long way round to find a creator, and the one place that ends it.',
  film:{src:`${own}/film-16x9.mp4`,preview:`${own}/film-preview.mp4`,vertical:`${own}/film-9x16.mp4`,captions:`${own}/captions.vtt`,poster:`${own}/poster-1672.webp`,duration:'30 s'},
  briefTitle:'Make people wait for something.',
  brief:'Before the Creative Market opens, we wanted one film for Facebook that every business owner and creator in Malawi would recognise themselves in. It had to name a frustration everyone knows, finding the right creative person by asking around, and leave people looking forward to what comes next, without giving away a launch date.',
  challenges:[
   {title:'A feeling, not a claim',text:'Everyone has a story about asking around for a photographer or a designer. The film had to show that frustration honestly, without claiming facts we can’t prove.'},
   {title:'Watched on mute',text:'Most people scroll Facebook with the sound off, so the story had to work from the pictures and the words on screen alone.'},
   {title:'Two audiences at once',text:'Businesses with briefs and young creators with portfolios on their phones are both waiting for the same thing. The film had to speak to both in under a minute.'},
   {title:'No date yet',text:'The site isn’t live, so the ending had to build anticipation and point to pamsika.com without promising a day.'},
  ],
  approachTitle:'Two people who keep missing each other.',
  approach:[
   {title:'Start with the group chat',text:'Thoko, who runs a café, asks a busy business group for a videographer by Friday. The replies pile up and burst out of the phone: “His number changed”, “He moved to Joburg”, “Who’s asking?”. Ask around, for years that’s been the plan, and a counter of creators found sits at zero.'},
   {title:'One picture for the problem',text:'The phone shrinks into one dot on a night map of the city. Lines from every business wander, loop and stop short of the creators they are looking for. Across town, Tadala, a graphic designer, has had three views this week.'},
   {title:'Then the snap',text:'Every tangled line pulls straight through one point, the night turns to daylight, and the point becomes the Creative Market. Then “We know people who…”, as on the Creative Market page: FILM, SHOOT, DESIGN, WRITE, RECORD and ANIMATE arrive one after another on one big card, each with its Creative Market hero effect, while the counter that was stuck at zero counts to six.'},
   {title:'Built in the Pamsika v3.0 design system',text:'Night for the problem, daylight for the market and a Dark-to-Blue gradient for the new Pamsika signature end card, where a point of light rises and lands as the logo’s arrow before the wordmark opens out to a four-note sound logo, with frosted glass panels and gradients built only from Pamsika blue, orange and dark. Type is Plus Jakarta Sans, bold caps headlines and light body, kept inside title-safe and Reels-safe areas. Every frame is animated in code to one timing system. No AI-generated video.'},
   {title:'Scored for the scroll',text:'An original 120 BPM score moves from a playful kalimba under the chat, to crickets and a ticking bass on the night map, a held breath and a snap, and an upbeat groove with one sound for each craft. The music was composed for the film, so there are no licensing limits.'},
  ],
  stills:[
   {image:`${own}/group-chat`,alt:'Headline Need a videographer by Friday? beside a glass phone showing a business group chat and Thoko Banda’s name chip',caption:'The group chat: everyone has a cousin.'},
   {image:`${own}/ask-around`,alt:'Headline Ask around. with a creators found counter at zero, as reply bubbles burst out of the phone',caption:'The frustration, said plainly.'},
   {image:`${own}/creator`,alt:'Tangled lines on a night map of the city, with a glass chip for Tadala Phiri, graphic designer, three views this week',caption:'The creator nobody can find.'},
   {image:`${own}/snap`,alt:'Every line snaps straight into one glass hub, Pamsika Creative Market, under the headline One place. Every creator.',caption:'One place, at last.'},
   {image:`${own}/crafts`,alt:'Headline We know people who above one large dark craft card, the word WRITE typing in beside a photo of a writer',caption:'We know people who write.'},
   {image:`${own}/payoff`,alt:'Headline Creators and briefs. One market. above a stack of craft cards meeting Thoko’s café launch brief in one glass card',caption:'Creators and briefs, one market.'},
  ],
  values:[
   {value:'Helping Malawian businesses grow',how:'The film speaks to the business owner who needs a creator by Friday, and shows there will be one place to find them.'},
   {value:'Keeping local identity at the centre',how:'Lilongwe group chats, Malawian names and a young Malawian creator carry the story.'},
   {value:'Using AI with human purpose',how:'AI tools helped build the animation in code, while the story, the words and every design choice were made for Malawi. There is no AI-generated imagery in the film.'},
   {value:'Sharing international work standards',how:'Motion-graphics craft, an original score and widescreen and vertical cuts for every feed.'},
  ],
  services:['Creative direction','Scriptwriting','Illustration','Motion design','Original music and sound design','Editing'],
  deliverables:['30 s teaser (16:9)','Feed cut for Facebook and Instagram (4:5)','Vertical cut for Reels, Stories and TikTok (9:16)','Broadcast-quality masters'],
  note:'This is Pamsika’s own work, made to announce the Creative Market. The people and chat messages in the film are illustrated and made up.',
  cta:{title:'Want people talking before you launch?',text:'Tell us what you’re about to open. We’ll help you make the film that gets people waiting for it.'}},
];
