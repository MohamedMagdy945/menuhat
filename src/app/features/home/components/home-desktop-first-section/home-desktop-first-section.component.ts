import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
} from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home-desktop-first-section',
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './home-desktop-first-section.component.html',
  styleUrl: './home-desktop-first-section.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeDesktopFirstSection {}

