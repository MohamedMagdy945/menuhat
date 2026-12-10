import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

/** العروض — no offers API yet, so the page shows an empty state. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  selector: 'app-offers',
  styleUrl: './offers.css',
  templateUrl: './offers.html',
})
export class Offers {}
