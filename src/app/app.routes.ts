import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { IntervalTrainer } from './pages/interval-trainer/interval-trainer';
import { IntervalVisualizer } from './pages/interval-visualizer/interval-visualizer';
import { PitchMatcher } from './pages/pitch-matcher/pitch-matcher';
import { Keyboard } from './pages/keyboard/keyboard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'interval-trainer', component: IntervalTrainer },
  { path: 'interval-visualizer', component: IntervalVisualizer },
  { path: 'pitch-matcher', component: PitchMatcher },
  { path: 'keyboard', component: Keyboard },
];
