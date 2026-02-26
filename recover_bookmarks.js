/**
 * recover_bookmarks.js — Bookmark Bar Switcher Recovery Scripts
 * Desc: Hardcoded bookmark recovery (v2) + state-swap recovery for misattributed bars.
 * Date: 2026-02-26
 */

const RECOVERY_BOOKMARKS = [
  {t:"My Projects - Apps Script",u:"https://script.google.com/home"},
  {t:"DEV - DASH GAS",u:"https://script.google.com/u/1/home/projects/1M2hkkrnF_mTwEpK8yEKWtC_-TPTSBKgQEBGUZdnPHJW53YSz_w6Y1rCA/edit"},
  {t:"DEV -Inspection Dashboard",u:"https://script.google.com/macros/s/AKfycbyottx2I7LTXniIY8GFyMNG349UWanmBTqAcRE-FSA/dev"},
  {t:"DEV_DASH ENVIRONMENT_2025-12-17 - Google Drive",u:"https://drive.google.com/drive/folders/1eXdxgl5gNGoohMkszc6bntIZPwYjLgmE?lfhs=2"},
  {t:"PROD - DASH GAS",u:"https://script.google.com/u/1/home/projects/1apwQqjfkiCzZ89UIBdzy8RuUWuIbn63DyrE8rVQCp9x9SSHm-h9gQSzx/edit"},
  {t:"PROD - Inspection Management App",u:"https://script.google.com/macros/s/AKfycbyFd3TCmqtBBqyW3GqzusdMCNEKPUP0_BD3p83ykx8/dev"},
  {t:"PROD_DASH ENVIRONMENT",u:"https://drive.google.com/drive/folders/1EeyWLgN5FOOsoDrGnSwGVsfVj1JPjsRZ?lfhs=2"},
  {t:"Canon ID Card Builder",u:"https://script.google.com/macros/s/AKfycbyD6RFzU9M-7uCzk11p6HvYAsuC6d-qG1weUsMWMCxd8rLvxUu0bS8-81e9tD2beg/exec"},
  {t:"Canon ID Card Builder",u:"https://script.google.com/macros/s/AKfycbyD6RFzU9M-7uCzk11p6HvYAsuC6d-qG1weUsMWMCxd8rLvxUu0bS8-81e9tD2beg/exec"},
  {t:"Web View MCFI Inspections Dashboard",u:"https://indyfire.com/dash/"},
  {t:"Create Prompt | Google AI Studio",u:"https://aistudio.google.com/prompts/new_chat"},
  {t:"ID_Card ENVIRONMENT - Google Drive",u:"https://drive.google.com/drive/folders/1kM9bC6QioOfO-Dwea042aacVmYAVxRcb?lfhs=2"},
  {t:"My Billing Account \u2013 Reports \u2013 Billing",u:"https://console.cloud.google.com/billing/01F166-A3DBAF-7EA570/reports;chartCostView=CUMULATIVE?project=mcfi-inspection-routes"},
  {t:"Dashboard (Dev Mode)",u:"https://script.google.com/macros/s/AKfycbxw_8v5mzSrlDUypNFzk5ImAtp6vyqZ7rhyVKP7sqY/dev"},
  {t:"MCFI \u2014 Sign In",u:"https://script.google.com/macros/s/AKfycbzSqUWA8TIehuA6pMnNLKJjpHg0BX9Eufsgdx16hg/dev"},
  {t:"Claude Console",u:"https://console.anthropic.com/login?returnTo=%2F%3F"},
  {t:"Starred - Google Drive",u:"https://drive.google.com/drive/starred?lfhs=2"},
  {t:"Dashboard | My Overview",u:"https://orders.bizee.com/dashboard/my-orders/overview"},
  {t:"\u2714 Edit PDF - easy, online, free - PDF24",u:"https://tools.pdf24.org/en/edit-pdf#s=1748449954640"},
  {t:"Gemini",u:"https://gemini.google.com/app"},
  {t:"Claude",u:"https://claude.ai/new"},
  {t:"ChatGPT",u:"https://chatgpt.com/?oai-dm=1&model=gpt-4o"},
  {t:"Dashboard | My Overview",u:"https://orders.bizee.com/dashboard/my-orders/overview"},
  {t:"My Projects - Apps Script",u:"https://script.google.com/home"},
  {t:"Canon ID Card Builder",u:"https://script.google.com/macros/s/AKfycbyD6RFzU9M-7uCzk11p6HvYAsuC6d-qG1weUsMWMCxd8rLvxUu0bS8-81e9tD2beg/exec"},
  {t:"Canon ID Card Builder",u:"https://script.google.com/macros/s/AKfycbyD6RFzU9M-7uCzk11p6HvYAsuC6d-qG1weUsMWMCxd8rLvxUu0bS8-81e9tD2beg/exec"},
  {t:"GSSP-US Digital Account Summary",u:"https://servicing.online.metlife.com/accounts/accountsSummary?grpNumber=5910358"},
  {t:"Sign in / First Due",u:"https://sizeup.firstduesizeup.com/auth/signin-v2"},
  {t:"Shellpoint Mortgage Servicing - Sign In",u:"https://signin.shellpointmtg.com/signin/myaccount"},
  {t:"Create Prompt | Google AI Studio",u:"https://aistudio.google.com/prompts/new_chat"},
  {t:"Indy Lawyer Finder",u:"https://www.indybar.org/?pg=clientReferrals"},
  {t:"ID_Card ENVIRONMENT - Google Drive",u:"https://drive.google.com/drive/folders/1kM9bC6QioOfO-Dwea042aacVmYAVxRcb?lfhs=2"},
  {t:"My Billing Account \u2013 Reports \u2013 Billing",u:"https://console.cloud.google.com/billing/01F166-A3DBAF-7EA570/reports;chartCostView=CUMULATIVE?project=mcfi-inspection-routes"},
  {t:"Logo",u:"https://consumer.myiuhealth.org/pages/home"},
  {t:"DEV -Inspection Dashboard",u:"https://script.google.com/macros/s/AKfycbyottx2I7LTXniIY8GFyMNG349UWanmBTqAcRE-FSA/dev"},
  {t:"DEV_DASH ENVIRONMENT_2025-12-17 - Google Drive",u:"https://drive.google.com/drive/folders/1eXdxgl5gNGoohMkszc6bntIZPwYjLgmE?lfhs=2"},
  {t:"PROD - Inspection Management App",u:"https://script.google.com/macros/s/AKfycbyFd3TCmqtBBqyW3GqzusdMCNEKPUP0_BD3p83ykx8/dev"},
  {t:"PROD_DASH ENVIRONMENT",u:"https://drive.google.com/drive/folders/1EeyWLgN5FOOsoDrGnSwGVsfVj1JPjsRZ?lfhs=2"},
  {t:"Twilio Console",u:"https://console.twilio.com/us1/develop/sms/regulatory-compliance/campaigns/BN55eb1ccc84203a820877e897a9e050ea/CM422d1e36db8e17b8db9723dd968fd702"},
  {t:"Dashboard (Dev Mode)",u:"https://script.google.com/macros/s/AKfycbxw_8v5mzSrlDUypNFzk5ImAtp6vyqZ7rhyVKP7sqY/dev"},
  {t:"MCFF Trainings - Google Drive",u:"https://drive.google.com/drive/folders/1L2bUA9YGMwD4SqEa9QUeLalRlWCdSuTw"},
  {t:"Firebase Studio",u:"https://studio.firebase.google.com/?utm_source=firebase&utm_medium=nav&utm_campaign=direct"},
  {t:"MCFI \u2014 Sign In",u:"https://script.google.com/macros/s/AKfycbzSqUWA8TIehuA6pMnNLKJjpHg0BX9Eufsgdx16hg/dev"},
  {t:"Claude Console",u:"https://console.anthropic.com/login?returnTo=%2F%3F"},
  {t:"Completed Checker - Google Sheets",u:"https://docs.google.com/spreadsheets/d/1vA8W6RbEymyCdM7W729EGf9GeNFo7K4TuMHzivsrSaI/edit?gid=152574446#gid=152574446"},
  {t:"script.google.com/macros/s/AKfycbw0o0riOfeCy3knOkeNhaADAfHebFjpIZCO6iGilw/dev",u:"https://script.google.com/macros/s/AKfycbw0o0riOfeCy3knOkeNhaADAfHebFjpIZCO6iGilw/dev"},
  {t:"USaeroSim GTC 580 - usaerosim.com",u:"https://usaerosim.com/#!/products/usaerosim-gtc-580"},
  {t:"Tax1099 - IRS Authorized",u:"https://web.tax1099.com/#/forms/manage/federalforms"},
  {t:"FSAVIONIX - GTC 580",u:"https://fsavionix.com/products/gtc-580"},
  {t:"RouteManagement_SS - Google Sheets",u:"https://docs.google.com/spreadsheets/d/1iVb3oqrrcgOlgOdNzJG-f_A-INUeCQpsT5ySFYBW9X4/edit?gid=219407100#gid=219407100"},
  {t:"Routing App",u:"https://fire-inspection-routing.web.app/"},
  {t:"fire-inspection-routing - Firebase console",u:"https://console.firebase.google.com/project/fire-inspection-routing/overview"},
  {t:"Google Maps",u:"https://www.google.com/maps/@39.7797845,-86.13275,11z?entry=ttu"},
  {t:"Widen Sidebar",u:"javascript:void(window.top.document.getElementsByClassName('script-application-sidebar')[0].style.width='500px')"},
  {t:"Manage Your Business Insurance | biBerk",u:"https://www.biberk.com/policyholders"},
  {t:"Get Certificates | biBERK",u:"https://www.biberk.com/policyholders/certificate/create"},
  {t:"policy declaration | biBerk",u:"https://www.biberk.com/policyholders/declaration"},
  {t:"My claims | Medicare",u:"https://www.medicare.gov/my/claims?dateRange=last36Months&sortBy=claim_from_date"},
  {t:"OBS Invoice-Payroll Wash - Google Sheets",u:"https://docs.google.com/spreadsheets/d/1T8MBf_UNfoz4HObSBSaQsbn7RxtuDUS6DcF-pODEco4/edit?gid=1190033434#gid=1190033434"},
  {t:"2025 OBS Pay Dates - Google Sheets",u:"https://docs.google.com/spreadsheets/d/1PvA7xcNpe1SC7SvwYcEN8Ek-q8ZtpvSTfPljsKIhAwM/edit?gid=1555832153#gid=1555832153"},
  {t:"Next Insurance - Billing",u:"https://portal.nextinsurance.com/billing"},
  {t:"Fire Inspections - Google Drive",u:"https://drive.google.com/drive/folders/1BEg00zO2NryprSxoPq1Ta_FiNOvLiEd8?lfhs=2"},
  {t:"Buy Mercedes Benz Parts & Accessories",u:"https://www.adsitco.com/"},
  {t:"Inspector Day - Google Sheets",u:"https://docs.google.com/spreadsheets/d/1tNzgNSdn_iI9Kgc_kNN4IKX07guvAFtGpPi9K8r2TXU/edit?gid=0#gid=0"},
  {t:"NETGEAR Router Orbi",u:"http://orbilogin.local/start.htm"},
  {t:"Starred - Google Drive",u:"https://drive.google.com/drive/starred?lfhs=2"},
  {t:"Swarm Simulator",u:"https://www.swarmsim.com/#/tab/all/unit/hive%20queen"},
  {t:"Dashboard | My Overview",u:"https://orders.bizee.com/dashboard/my-orders/overview"},
  {t:"PublicRecords.us - Public Data Records",u:"https://www.publicrecords.us/"},
  {t:"p5.js Web Editor",u:"https://editor.p5js.org/"},
  {t:"New chat",u:"https://chat.openai.com/chat"},
  {t:"My Drive - Google Drive",u:"https://drive.google.com/drive/my-drive?lfhs=2"},
  {t:"Inspections / First Due",u:"https://testdaily.firstdue.com/fire-inspection-v2/list"},
  {t:"Responder V2 / First Due",u:"https://sizeup.firstduesizeup.com/responderV2/index?did=30234282"},
  {t:"ShadeFX | Retractable Solutions",u:"https://shadefx.com/"},
  {t:"\u2714 Edit PDF - PDF24",u:"https://tools.pdf24.org/en/edit-pdf#s=1748449954640"},
  {t:"OBS Admin",u:"https://www.mobile-eyes.com/PRODUCT_MELogin.asp"},
  {t:"OBS Inspection",u:"https://www.mobile-eyes.com/MEMobile_Login.asp?Msg=T"},
  {t:"Gemini",u:"https://gemini.google.com/app"},
  {t:"MapIndy",u:"https://maps.indy.gov/MapIndy/"},
  {t:"Claude",u:"https://claude.ai/new"},
  {t:"ChatGPT",u:"https://chatgpt.com/?oai-dm=1&model=gpt-4o"},
  {t:"Messages & Calls",u:"https://nuui.us.grasshopper.com/Messages"},
  {t:"Admin console",u:"https://admin.google.com/u/2/ac/home"},
  {t:"servicing.shellpointmtg.com",u:"https://servicing.shellpointmtg.com/servicing/1018513975/payments/view-pending-payment"},
  {t:"Dashboard | My Overview",u:"https://orders.bizee.com/dashboard/my-orders/overview"},
  {t:"NETGEAR Router Orbi",u:"http://orbilogin.com/start.htm"},
  {t:"Grasshopper Virtual Phone System",u:"https://grasshopper.com/offer/direct/"},
  {t:"OBS Admin - Google Drive",u:"https://drive.google.com/drive/folders/1U1U3-MRiTATWPtSi_s0-eg9YJBBRCVpK?lfhs=2"},
  {t:"Admin console",u:"https://admin.google.com/u/1/ac/home?hl=en"},
  {t:"My Apps - AppSheet",u:"https://www.appsheet.com/home/apps"},
  {t:"OBS Route Management",u:"https://script.google.com/macros/s/AKfycbzZNX0p4sQto7a5FJQC6KjHMKpTBZOJ6dyr8D4HDB6kr40Td-l-GU4tZesgVbJG04HT/exec"},
  {t:"OBS List Management",u:"https://script.google.com/macros/s/AKfycbwqai8Iwwk4EJzAnqk9lGx4r15Dvzild5Mi3-1Q_0j7Cf9d3zOPfWkMurCv8oUvo04/exec"},
  {t:"OBS Inspector Management",u:"https://script.google.com/macros/s/AKfycbzSpnxE2Sx61DUDTJduO3wMk0JzJcYonIVQlwmz8qFYMUYQ38786ERFgRhHlyGBbvA/exec"},
  {t:"Home \u2013 ChristINside \u2013 Stripe",u:"https://dashboard.stripe.com/dashboard"},
  {t:"Fire Inspectors Association of Indiana",u:"https://www.fiai.us/event-5467536/Registration"},
  {t:"Tax1099 Login",u:"https://www.tax1099.com/Account/Login"},
  {t:"Starred - Google Drive",u:"https://drive.google.com/drive/starred?lfhs=2"},
  {t:"Paychex Flex",u:"https://myapps.paychex.com/landing_remote/login.do?lang=en"},
  {t:"Messi vs Ronaldo",u:"https://www.messivsronaldo.app/#whos-the-best"},
  {t:"Nationwide Retirement Plans",u:"https://www.nrsforu.com/rsc-web-preauth/index.html"},
  {t:"IFDR \u2013 IFD Resources",u:"https://ifdresourc.es/v5/"},
  {t:"46299 ZIP Code Map",u:"https://www.unitedstateszipcodes.org/"},
  {t:"Welcome \u2013 OBSFire \u2013 Google Cloud console",u:"https://console.cloud.google.com/welcome?project=obsfire"},
  {t:"OBS Dashboard - Google Sheets",u:"https://docs.google.com/spreadsheets/d/1rJn898TWn5qb5ayjPhrzdx9pJdOnxdIDunJelbLmSdc/edit#gid=991906336"},
  {t:"OBS SqFt Search - Google Sheets",u:"https://docs.google.com/spreadsheets/d/1dsBmVweIyypFxasgLxION-NDjaDUKFqjDBu4IZa3KQQ/edit#gid=1700591719"},
  {t:"Export Prep Sheet - Google Sheets",u:"https://docs.google.com/spreadsheets/d/1RhyqiZlNT8f25KzlM40QM4sQZM91B2IP12fGJN44_4w/edit#gid=0"},
  {t:"Billing overview - OpenAI API",u:"https://platform.openai.com/account/billing/overview"},
  {t:"Next Insurance - Home",u:"https://portal.nextinsurance.com/home"},
  {t:"Brainstorm ID - ID Maker - Print",u:"https://brainstormidsupply.com/id-maker/print"},
  {t:"OpenAI Status",u:"https://status.openai.com/#"},
  {t:"Open Indy Data Portal",u:"https://data.indy.gov/"},
  {t:"Buildings with Addresses | Open Indy Data Portal",u:"https://data.indy.gov/datasets/IndyGIS::buildings-with-addresses/explore"},
  {t:"Search for 'square footage' | Open Indy Data Portal",u:"https://data.indy.gov/search?q=square%20footage"},
  {t:"Paychex Flex",u:"https://myapps.paychex.com/landing_remote/login.do"},
  {t:"Google Sheets",u:"https://docs.google.com/spreadsheets/u/0/"},
  {t:"Google Forms",u:"https://docs.google.com/forms/u/0/"},
  {t:"INSPECTOR I QUIZZES & TESTS 8TH ED | ifia",u:"https://www.illinoisfireinspectors.org/quizzes-tests"},
  {t:"Obsidiant Indy Registration",u:"https://vendor.indy.gov/s/"},
  {t:"Patient Portal",u:"https://www.medfusion.net/fortesportsmedicineandorthopedics-27126/portal/#/dashboard"},
  {t:"Login | Vendor Registration",u:"https://vendor.indy.gov/login?ec=302&startURL=%2Fs%2F"},
  {t:"Bev Paychex",u:"https://myapps.paychex.com/"},
  {t:"Invitae | Genetic Testing",u:"https://www.invitae.com/patients/dashboard/result-progress/3918482/status"},
  {t:"Client Dashboard",u:"https://orders.incfile.com/dashboard/setting/overview/my-profile"},
  {t:"1 - City Purchasing Main",u:"https://www.indy.gov/agency/office-of-finance-and-management-purchasing-division"},
  {t:"1 - City Contracts",u:"https://www.indy.gov/workflow/find-bid-opportunities"},
  {t:"indy.gov",u:"https://www.indy.gov/workflow/find-bid-opportunities"},
  {t:"indy.gov",u:"https://www.indy.gov/activity/register-your-business-as-a-vendor-with-the-city-county"},
  {t:"My BSF",u:"https://www.mybsf.org/lessons-user"},
  {t:"Ascension",u:"https://www.ascension.visitpay.com/Home"},
  {t:"Patient Portal",u:"https://7598-1.portal.athenahealth.com/"},
  {t:"Amyloidosis Foundation",u:"https://amyloidosis.org/"},
  {t:"Mark Harris (fireman) | Creative Market",u:"https://creativemarket.com/users/fireman#collections"},
  {t:"My SiteGround Account",u:"https://my.siteground.com/websites/list"},
  {t:"Lively",u:"https://bmo.livelyme.com/individual/dashboard"},
  {t:"Dixon ZTR 5423 Operator's Manual",u:"https://www.manualslib.com/manual/705544/Dixon-Ztr-5423.html?page=45#manual"},
  {t:"PERF Retirement Benefit Calculator | INPRS",u:"https://myinprsretirement.org/calculators/retirement-benefit/perf/"},
  {t:"Administration Login",u:"http://www.managemydirectory.com/admin/login.php"},
  {t:"ChristINside",u:"http://www.christinside.com/"},
  {t:"Assessor Property Cards",u:"http://maps.indy.gov/AssessorPropertyCards/"},
  {t:"Side Effect - Keep That Same Old Feeling - YouTube",u:"https://www.youtube.com/watch?v=IhXt_J-6Ick"},
  {t:"Gmail",u:"https://accounts.google.com/b/0/AddMailService"},
  {t:"YouTube",u:"https://youtube.com/"},
  {t:"Maps",u:"https://maps.google.com/"},
  {t:"indy.gov",u:"https://www.indy.gov/agency/office-of-finance-and-management-purchasing-division"},
  {t:"Downloads \u2013 Honeycomb Aeronautical",u:"https://flyhoneycomb.com/pages/downloads"},
  {t:"First patient to try FDA-approved drug for amyloidosis",u:"https://medicine.iu.edu/blogs/research-updates/first-patient-to-try-fda-approved-drug-for-amyloidosis-developed-with-support-from-indiana-ctsi-is-thankful"},
  {t:"Remembering Dr. Merrill Benson - Amyloidosis Research Consortium",u:"https://arci.org/remembering-dr-merrill-benson/"},
  {t:"levi schechtmann - Google Search",u:"https://www.google.com/search?q=levi+schechtmann"},
  {t:"Levi.sct - Pianoartist",u:"https://levischechtmann.com/"},
  {t:"Polymyalgia Rheumatica (PMR)",u:"https://my.clevelandclinic.org/health/diseases/25215-polymyalgia-rheumatica#management-and-treatment"},
  {t:"Giant Cell Arteritis (Temporal Arteritis)",u:"https://my.clevelandclinic.org/health/diseases/temporal-arteritis-giant-cell-arteritis"},
];

// Also recover the 2 subfolders
const RECOVERY_FOLDERS = [
  {t:"ins_claim", children:[]},
  {t:"New folder", children:[
    {t:"OBS Export - Google Drive",u:"https://drive.google.com/drive/folders/1GvMdKDD6YnouvreEpH61lCIO9xujfBtY?lfhs=2"},
    {t:"Export Prep Sheet - Google Sheets",u:"https://docs.google.com/spreadsheets/d/1RhyqiZlNT8f25KzlM40QM4sQZM91B2IP12fGJN44_4w/edit?gid=1583838223#gid=1583838223"},
  ]},
];

async function recoverBookmarksV2() {
    const GUARD_KEY = 'recoveryV2Done';
    const data = await chrome.storage.local.get(GUARD_KEY);
    if (data[GUARD_KEY]) {
        console.log('RecoveryV2: Already completed.');
        return;
    }

    console.log(`RecoveryV2: Starting — ${RECOVERY_BOOKMARKS.length} bookmarks to restore...`);

    try {
        // Find storage folder
        const otherChildren = await chrome.bookmarks.getChildren('2');
        let storageFolder = otherChildren.find(c => c.title === '_BookmarkSwitcher_Storage');
        if (!storageFolder) {
            console.error('RecoveryV2: No _BookmarkSwitcher_Storage folder!');
            return;
        }

        // Find Default folder
        const storageChildren = await chrome.bookmarks.getChildren(storageFolder.id);
        let defaultFolder = storageChildren.find(c => c.title === 'Default');
        if (!defaultFolder) {
            defaultFolder = await chrome.bookmarks.create({
                parentId: storageFolder.id,
                title: 'Default'
            });
        }

        // Check if already recovered
        const existing = await chrome.bookmarks.getChildren(defaultFolder.id);
        if (existing.length > 10) {
            console.log(`RecoveryV2: Default already has ${existing.length} items, skipping.`);
            await chrome.storage.local.set({ [GUARD_KEY]: true });
            return;
        }

        // Create all bookmarks
        let count = 0;
        for (const bm of RECOVERY_BOOKMARKS) {
            await chrome.bookmarks.create({
                parentId: defaultFolder.id,
                title: bm.t,
                url: bm.u
            });
            count++;
        }

        // Create folders
        for (const folder of RECOVERY_FOLDERS) {
            const f = await chrome.bookmarks.create({
                parentId: defaultFolder.id,
                title: folder.t
            });
            for (const child of folder.children) {
                await chrome.bookmarks.create({
                    parentId: f.id,
                    title: child.t,
                    url: child.u
                });
                count++;
            }
        }

        console.log(`RecoveryV2: ✅ Restored ${count} bookmarks into Default storage folder.`);
        console.log('RecoveryV2: Switch to "Default" bar in the popup to see them!');

        await chrome.storage.local.set({ [GUARD_KEY]: true });
    } catch (err) {
        console.error('RecoveryV2: ERROR:', err);
    }
}

/**
 * RECOVERY: State Swap — Feb 26, 2026
 * Fixes misattributed bar state after Mac restart corruption.
 * The 12 items in the live bar are actually Develop Bar content,
 * and the 154 items in Default storage are the real Default content.
 * This function swaps them to the correct locations.
 */
async function recoverStateSwap() {
    const GUARD_KEY = 'recoverySwapDone';
    const data = await chrome.storage.local.get(GUARD_KEY);
    if (data[GUARD_KEY]) {
        console.log('RecoverySwap: Already completed.');
        return;
    }

    console.log('RecoverySwap: Starting state swap recovery...');

    try {
        // --- Locate storage infrastructure ---
        const otherChildren = await chrome.bookmarks.getChildren('2');
        const storageFolder = otherChildren.find(c => c.title === '_BookmarkSwitcher_Storage');
        if (!storageFolder) {
            console.error('RecoverySwap: No _BookmarkSwitcher_Storage folder!');
            return;
        }

        const storageChildren = await chrome.bookmarks.getChildren(storageFolder.id);

        // --- Find Default folder (should have ~154 items) ---
        const defaultFolder = storageChildren.find(c => c.title === 'Default');
        if (!defaultFolder) {
            console.error('RecoverySwap: Default folder not found in storage!');
            return;
        }
        const defaultItems = await chrome.bookmarks.getChildren(defaultFolder.id);
        console.log(`RecoverySwap: Default storage has ${defaultItems.length} items`);

        // --- Find or create Develop Bar folder ---
        let developFolder = storageChildren.find(c => c.title === 'Develop Bar');
        if (!developFolder) {
            developFolder = await chrome.bookmarks.create({
                parentId: storageFolder.id,
                title: 'Develop Bar'
            });
            console.log('RecoverySwap: Created Develop Bar storage folder');
        }

        // --- Get live bar items (excluding indicator bookmarks) ---
        const barChildren = await chrome.bookmarks.getChildren('1');
        const isIndicator = (node) => {
            if (!node.url) return false;
            return node.url.includes('indicator.html?bar=') ||
                   node.url.startsWith('https://bookmark-bar-switcher.indicator/') ||
                   node.url.includes('marker.html?bar=') ||
                   node.url.includes('bookmark-switcher-state');
        };
        const realBarItems = barChildren.filter(c => !isIndicator(c));
        const indicatorItems = barChildren.filter(c => isIndicator(c));
        console.log(`RecoverySwap: Live bar has ${realBarItems.length} real items, ${indicatorItems.length} indicators`);

        // --- Safety gate: only run if counts match the expected corruption pattern ---
        if (defaultItems.length < 50) {
            console.warn(`RecoverySwap: Default only has ${defaultItems.length} items (expected ~154). Aborting for safety.`);
            return;
        }
        if (realBarItems.length > 50) {
            console.warn(`RecoverySwap: Bar has ${realBarItems.length} items (expected ~12). State may already be correct. Aborting.`);
            return;
        }

        // --- Step 1: Remove indicator bookmarks from bar ---
        for (const ind of indicatorItems) {
            try { await chrome.bookmarks.remove(ind.id); } catch (_) {}
        }
        console.log(`RecoverySwap: Removed ${indicatorItems.length} indicator(s)`);

        // --- Step 2: Move bar items → Develop Bar storage ---
        // Clear any stale items in Develop Bar storage first
        const staleDevItems = await chrome.bookmarks.getChildren(developFolder.id);
        for (const item of staleDevItems) {
            try { await chrome.bookmarks.removeTree(item.id); } catch (_) {}
        }

        for (const item of realBarItems) {
            await chrome.bookmarks.move(item.id, { parentId: developFolder.id });
        }
        console.log(`RecoverySwap: Moved ${realBarItems.length} items → Develop Bar storage`);

        // --- Step 3: Move Default storage items → live bar ---
        for (const item of defaultItems) {
            await chrome.bookmarks.move(item.id, { parentId: '1' });
        }
        console.log(`RecoverySwap: Moved ${defaultItems.length} items → live bookmark bar`);

        // --- Step 4: Set activeBar to "Default" ---
        await chrome.storage.local.set({ activeBar: 'Default' });
        try { await chrome.storage.session.set({ activeBar: 'Default' }); } catch (_) {}

        console.log('RecoverySwap: ✅ State swap complete!');
        console.log(`RecoverySwap: Default (${defaultItems.length} items) → live bar`);
        console.log(`RecoverySwap: Develop Bar (${realBarItems.length} items) → storage`);
        console.log('RecoverySwap: Open the popup to verify, then switch bars to test.');

        // --- Set guard key so this never runs again ---
        await chrome.storage.local.set({ [GUARD_KEY]: true });
    } catch (err) {
        console.error('RecoverySwap: CRITICAL ERROR:', err);
    }
}

// --- Run recovery scripts ---
recoverBookmarksV2();
recoverStateSwap();
