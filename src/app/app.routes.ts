import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { IntervalTrainer } from './pages/interval-trainer/interval-trainer';
import { IntervalVisualizer } from './pages/interval-visualizer/interval-visualizer';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'interval-trainer', component: IntervalTrainer },
  { path: 'interval-visualizer', component: IntervalVisualizer },
];
