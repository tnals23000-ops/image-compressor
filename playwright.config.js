import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests/browser',timeout:60000,workers:1,fullyParallel:false,
 reporter:[['list'],['json',{outputFile:'qa/results.json'}]],
 use:{baseURL:'http://127.0.0.1:4173',acceptDownloads:true,trace:'retain-on-failure'},
 projects:[{name:'desktop-chromium',use:{browserName:'chromium',viewport:{width:1440,height:1000}}},{name:'mobile-390-chromium',use:{browserName:'chromium',viewport:{width:390,height:844},isMobile:true,hasTouch:true}}],
 webServer:{command:'npm start',url:'http://127.0.0.1:4173',reuseExistingServer:false}
});
