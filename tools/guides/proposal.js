const {Rec,resetDb,sql,totp,sleep}=require('./lib');
const EMAIL='tadala.studio@example.com', PW='chitenje prints for the lake';
const now=()=>new Date().toISOString().slice(0,19).replace('T',' ');
(async()=>{resetDb();const r=new Rec('proposal');await r.start();const p=r.p;r.silent=true;
 // set-up, not filmed: a creator account with two-step sign-in, and some open briefs
 await r.go('/account/sign-up/');await p.fill('#su-name','Tadala Phiri');await p.fill('#su-email',EMAIL);await p.fill('#su-password',PW);await p.check('.acct-form > .acct-check input');
 await p.click('.acct-form > button[type=submit]');await p.waitForSelector('#setup-code');await sleep(500);await p.fill('#setup-code',totp(r.secret));await p.click('.acct-setup button[type=submit]');
 await p.waitForSelector('.acct-codes');await p.check('.acct-codes .acct-check input');await p.click('.acct-codes .button-primary');await p.waitForURL('**/account/**');
 const n=now();const me=JSON.parse(sql(`select id from users where email='${EMAIL}'`))[0].id;
 sql(`UPDATE users SET email_verified_at='${n}' WHERE id=${me}`);
 sql(`INSERT INTO creator_profiles (user_id,handle,headline,bio,location,disciplines,links,created_at,updated_at) VALUES (${me},'tadala-designs','Chitenje fashion and print designer','I design wax-print dresses and patterns for brands, weddings and fashion shows across Malawi.','Lilongwe, Malawi','["Design and branding","Illustration and 3D design"]','[]','${n}','${n}')`);
 sql(`INSERT INTO users (email,password_hash,display_name,is_org,status,email_verified_at,terms_version,terms_accepted_at,created_at,updated_at) VALUES ('kondwani@chisomojuices.example','x','Kondwani Banda',1,'active','${n}','v1','${n}','${n}','${n}')`);
 const org=JSON.parse(sql("select id from users where email='kondwani@chisomojuices.example'"))[0].id;
 const jobs=[['Mzuzu Coffee Co.','Photos for our new coffee bags','Photography',120000,250000,'Mzuzu'],
  ['Lake Shore Lodge','A 30-second video for our Easter offer','Film and video',300000,600000,'Mangochi'],
  ['Chisomo Juices','Label design for a new mango juice','Design and branding',150000,300000,'Lilongwe'],
  ['Zomba Organics','Write ten Facebook posts in Chichewa and English','Writing and content',60000,120000,'Zomba']];
 const desc={'Mzuzu Coffee Co.':'Clean product photos of our three coffee bags on a wooden table, plus four photos of beans and brewing for Instagram. We can send the bags to you.','Lake Shore Lodge':'A short video of the lodge, the beach and our Easter lunch for Facebook and WhatsApp status. Filming on one day in March, with music we can use.','Chisomo Juices':'We are launching a new 500 ml mango juice in March. We need a bright label that works on a small bottle and in a Facebook advert: front label, back label with ingredients, and a version for a 5 litre jar. Our colours are orange and green. Please show us two ideas first.','Zomba Organics':'Ten short posts about our honey and dried fruit, each in Chichewa and English, with ideas for the photo to go with it.'};
 for(const [o,t,d,a,b,l] of jobs)sql(`INSERT INTO jobs (client_id,org_name,title,description,discipline,budget_min,budget_max,location,remote,status,created_at,updated_at) VALUES (${org},'${o}','${t}','${desc[o]}','${d}',${a},${b},'${l}',1,'open','${n}','${n}')`);
 const jid=JSON.parse(sql("select id from jobs where org_name='Chisomo Juices'"))[0].id;
 r.silent=false;
 r.chapter(1,'Find a brief');
 await r.cap('Open briefs are on pamsika.com/briefs','New briefs from businesses across Malawi','Open briefs are listed at pamsika dot com slash briefs.');await r.go('/briefs/',2.4);
 await r.cap('Look for work in your discipline');await r.scrollY(380,1.2);await r.hold(1.6);
 await r.cap('Tap a brief to read it');await r.tap(`a[href="/briefs/${jid}/"]`,{after:0.6,nav:true});
 r.chapter(2,'Read the brief');await r.cap('Read what they need, the budget and the deadline');await r.hold(1);await r.scrollY(420,1.4);await r.hold(1.6);
 await r.cap('Tap “Send a proposal”');await r.tap('a[href^="/account/propose/"]',{after:0.6,nav:true});
 r.chapter(3,'Write your proposal');
 await r.cap('Say how you would take on the brief','Mention similar work you’ve done','Say how you would take on the brief, and mention similar work you’ve done.');
 await r.type('#pf-letter','I would sketch two label ideas in your orange and green, with a mango print inspired by chitenje. After you choose one, I prepare the front, back and 5 litre versions, ready for the printer.',{cps:55});
 await r.cap('Set your price and how many days you need');await r.type('#pf-amount','220000',{cps:12,clear:true});await r.type('#pf-days','7',{cps:8,clear:true});
 await r.cap('Tap “Send proposal”','The business is told straight away');await r.tap('.acct-form button.button-primary',{after:0.4,nav:true});await r.settle();await sleep(800);await r.hold(1.6);
 // the business replies
 const tid=JSON.parse(sql('select id from threads order by id desc limit 1'))[0].id;
 sql(`INSERT INTO messages (thread_id,sender_id,kind,body,created_at) VALUES (${tid},${org},'text','Thank you Tadala! We like the chitenje idea. Could you show a version with a green background too?','${now()}')`);sql(`UPDATE threads SET last_message_at='${now()}' WHERE id=${tid}`);
 r.chapter(4,'Talk on Pamsika');
 await r.cap('Replies arrive in Messages','We email you when there’s a new one','Replies arrive in Messages, and we email you when there is a new one.');await r.go(`/account/messages/?t=${tid}`,2.6);
 await r.cap('Answer questions here','Keep contact details and payment on Pamsika','Answer questions here. Keep contact details and payment on Pamsika, so you’re protected.');
 await r.type('#ms-body','Yes, I can do both. I will send the two ideas by Friday.',{cps:26});
 await r.tap('.ms-main button[aria-label="Send"]',{after:1.6});
 r.chapter(5,'Get hired');
 await r.cap('When they hire you, the contract appears here','Then you can start the work','When they hire you, the contract appears right here, and you can start the work.');await r.hold(1.5);
 await r.go('/account/briefs/?tab=proposals',2.4);
 await r.stop();})().catch(e=>{console.error(e);process.exit(1)});
