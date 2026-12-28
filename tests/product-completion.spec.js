const {test,expect}=require("@playwright/test");
function key(date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");}
async function seed(page){
 const now=new Date(),anchor=new Date(now),past=new Date(now);anchor.setDate(now.getDate()-11);past.setDate(now.getDate()-1);
 const lastPeriodStart=key(anchor),previous=key(past);
 await page.addInitScript(({lastPeriodStart,previous})=>{
   if(!localStorage.getItem("moonii:settings:local"))localStorage.setItem("moonii:settings:local",JSON.stringify({name:"Test",region:"",language:"en",country:"",cycleLength:28,periodLength:5,lastPeriodStart}));
   if(!localStorage.getItem("moonii:logs:local"))localStorage.setItem("moonii:logs:local",JSON.stringify({[previous]:{moods:["calm"],energy:4,sleep:"Good",notes:"Original note"}}));
 },{lastPeriodStart,previous});
 return previous;
}
test("cycle navigation, settings and return to current cycle",async({page})=>{
 await seed(page);await page.setViewportSize({width:390,height:844});await page.goto("http://localhost:8081/cycle");
 await expect(page.getByTestId("cycle-wheel")).toBeVisible({timeout:30000});
 const range=await page.getByTestId("cycle-current").textContent();
 await page.getByTestId("cycle-next").click();
 await expect(page.getByTestId("cycle-current")).not.toHaveText(range);
 await page.getByTestId("cycle-current").click();
 await expect(page.getByTestId("cycle-current")).toHaveText(range);
 await page.getByTestId("cycle-day-5").click();
 await expect(page.getByTestId("cycle-wheel")).toContainText("Menstrual");
 await page.goto("http://localhost:8081/profile");
 await page.getByTestId("edit-cycle-settings").click();
 await page.getByTestId("profile-cycle-length").fill("30");
 await page.getByTestId("profile-save-settings").click();
 await expect(page.getByTestId("profile-cycle-length")).toHaveCount(0);
 await page.reload();
 await page.getByTestId("edit-cycle-settings").click();
 await expect(page.getByTestId("profile-cycle-length")).toHaveValue("30");
});
// Beta v1: the Log tab is a calendar. A past day opens its day card; the
// pencil edits it, the bin deletes it (with a confirmation).
async function openDay(page,date){
 await page.goto("http://localhost:8081/log");
 await expect(page.getByTestId("log-calendar")).toBeVisible({timeout:30000});
 if(!(await page.getByTestId("log-day-"+date).count()))await page.getByTestId("log-prev-month").click();
 await page.getByTestId("log-day-"+date).click();
 await expect(page.getByTestId("day-card")).toBeVisible();
}
test("edit a historical daily log without writing today's log",async({page})=>{
 const previous=await seed(page);await openDay(page,previous);
 await expect(page.getByTestId("day-card")).toContainText("Original note");
 await page.getByTestId("day-card-edit").click();
 await expect(page.getByTestId("daily-log-note")).toHaveValue("Original note");
 await page.getByTestId("daily-log-note").fill("Edited historical note");
 await page.getByTestId("daily-log-save").click();
 await page.reload();
 await page.getByTestId("log-tab-journal").click({timeout:30000});
 await expect(page.getByTestId("journal-"+previous)).toContainText("Edited historical note");
 const logs=await page.evaluate(()=>JSON.parse(localStorage.getItem("moonii:logs:local")));
 expect(Object.keys(logs)).toEqual([previous]);expect(logs[previous].notes).toBe("Edited historical note");
});
// Beta v1: one magazine-style report per finished cycle, listed under My reports.
test("a finished cycle appears in My reports and opens its report",async({page})=>{
 const now=new Date(),prevStart=new Date(now);prevStart.setDate(now.getDate()-39);
 const start=key(prevStart);
 await seed(page);
 await page.addInitScript((start)=>{localStorage.setItem("moonii:extras:local",JSON.stringify({tipsShown:{},checkins:{},periodStarts:[start],consent:[],notifications:null}));},start);
 await page.goto("http://localhost:8081/cycle");
 await page.getByTestId("report-cover-"+start).click({timeout:30000});
 await expect(page.getByTestId("cycle-report")).toBeVisible();
 await expect(page.getByTestId("report-length")).toHaveText("28");
 await expect(page.getByTestId("report-nothing-stood-out")).toBeVisible();
});

test("privacy, daily reminder and past log deletion",async({page})=>{
 const previous=await seed(page);
 await page.setViewportSize({width:390,height:844});
 await page.goto("http://localhost:8081/profile");
 await expect(page.getByTestId("profile-privacy")).toBeVisible({timeout:30000});
 await page.goto("http://localhost:8081/");
 await page.getByTestId("home-reminders").click();
 await expect(page.getByTestId("open-notification-settings")).toBeVisible();
 await page.getByTestId("reminder-check-in").click();
 await page.getByTestId("log-opt-journal").click();
 await expect(page.getByTestId("daily-log-note")).toBeVisible();
 await openDay(page,previous);
 await page.getByTestId("day-card-delete").click();
 await page.getByTestId("day-card-confirm-delete").click();
 await expect(page.getByTestId("day-card")).toHaveCount(0);
 const logs=await page.evaluate(()=>JSON.parse(localStorage.getItem("moonii:logs:local")));
 expect(logs[previous]?.deleted??!logs[previous]).toBeTruthy();
});
test("existing completed account does not reopen questionnaire",async({page})=>{
 await seed(page);await page.goto("http://localhost:8081/onboarding");
 await expect(page.getByTestId("home-wheel")).toBeVisible({timeout:30000});
 await expect(page.getByPlaceholder("DD/MM/YYYY")).toHaveCount(0);
});
