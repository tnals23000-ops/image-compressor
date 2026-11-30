import {defineConfig} from '@playwright/test';
const baseURL=`http://127.0.0.1:${process.env.PORT || 4173}`;
export default defineConfig({testDir:'./tests/browser',timeout:60000,workers:1,fullyParallel:false,
 reporter:[['list'],['json',{outputFile:'qa/results.json'}]],
 use:{baseURL,acceptDownloads:true,trace:'retain-on-failure'},
 projects:[{name:'desktop-chromium',use:{browserName:'chromium',viewport:{width:1440,height:1000}}},{name:'mobile-390-chromium',use:{browserName:'chromium',viewport:{width:390,height:844},isMobile:true,hasTouch:true}}],
 webServer:{command:'npm start',url:baseURL,reuseExistingServer:false}
});
