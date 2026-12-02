// Entry point: registers each screen with the shell, then starts the app.
import { screens, start } from './app.js';
import { AllScreen } from './ui/all.js';

screens.All = AllScreen;

start();
