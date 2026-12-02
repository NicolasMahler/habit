// Entry point: registers each screen with the shell, then starts the app.
import { screens, start } from './app.js';
import { AllScreen } from './ui/all.js';
import { UpNextScreen } from './ui/upnext.js';
import { ChorePage } from './ui/chorePage.js';
import { HabitsScreen, HabitPage } from './ui/habits.js';
import { SettingsScreen } from './ui/settings.js';

screens.All = AllScreen;
screens.UpNext = UpNextScreen;
screens.ChorePage = ChorePage;
screens.Habits = HabitsScreen;
screens.HabitPage = HabitPage;
screens.Settings = SettingsScreen;

start();
