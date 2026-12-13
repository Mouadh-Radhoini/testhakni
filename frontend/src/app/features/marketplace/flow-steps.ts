import { Component, input } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/i18n';

/**
 * Rappel du parcours en 3 etapes (demande -> offre -> acceptation), affiche en haut des pages
 * "Mes demandes", "Demandes des clients", "Mes offres envoyees" et "Offres recues".
 * `current` met en avant l'etape ou se trouve l'utilisateur sur cette page.
 */
@Component({
  selector: 'app-flow-steps',
  imports: [TranslatePipe],
  template: `
    <ol class="flow" [attr.aria-label]="'flow.title' | t">
      @for (s of steps; track s) {
        <li [class.current]="current() === s">
          <span class="num">{{ s }}</span>
          <span>{{ ('flow.s' + s) | t }}</span>
        </li>
      }
    </ol>
  `,
  styles: `
    .flow { list-style: none; margin: 0 0 1rem; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; }
    li { display: flex; align-items: center; gap: 0.6rem; padding: 0.6rem 0.8rem; border-radius: var(--radius-sm);
         background: var(--c-surface-2); border: 1px solid var(--c-border); color: var(--c-muted); font-size: 0.92rem; }
    li.current { background: var(--c-primary-soft); border-color: var(--c-primary); color: var(--c-text); font-weight: 600; }
    .num { flex: none; width: 1.6rem; height: 1.6rem; border-radius: 50%; display: grid; place-items: center;
           background: var(--c-border); color: var(--c-text); font-weight: 700; font-size: 0.85rem; }
    li.current .num { background: var(--c-primary); color: #fff; }
    @media (max-width: 640px) { .flow { grid-template-columns: 1fr; } }
  `,
})
export class FlowSteps {
  readonly current = input<1 | 2 | 3>(1);
  protected readonly steps = [1, 2, 3] as const;
}
