// Entry point: registers each screen with the shell, then starts the app.
import { screens, start } from './app.js';
import { AllScreen } from './ui/all.js';
import { UpNextScreen } from './ui/upnext.js';
import { ChorePage } from './ui/chorePage.js';

screens.All = AllScreen;
screens.UpNext = UpNextScreen;
screens.ChorePage = ChorePage;

start();
