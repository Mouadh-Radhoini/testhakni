import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { catchError, forkJoin, Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User, Service, ServiceCategory } from '../../core/models';
import { Review, Report } from '../../core/marketplace.models';
import { I18n, TranslatePipe, tr } from '../../core/i18n/i18n';
import { Icon, IconName } from '../../shared/icon';
import { Feedback, PageState } from './page-state';

type Section = 'dashboard' | 'users' | 'services' | 'reviews' | 'reports' | 'bookings';
type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'EXPIRED';

/** Reservation vue par l'admin, avec l'etat de son paiement Stripe (GET /api/admin/bookings). */
interface AdminBooking {
  id: string;
  title: string;
  customerId: string;
  providerId: string;
  serviceId: string | null;
  price: number;
  date: string | null;
  status: string;
  bookedAt: string | null;
  paymentStatus: PaymentStatus | null;
  paidAmount: number | null;
  paidCurrency: string | null;
  paidAt: string | null;
}

/** Une carte de la liste (services, avis, signalements), deja prete a afficher. */
interface Row {
  id: string;
  title: string;
  details: string;
  action?: string;
  enabled?: boolean;
  kicker?: string;
  badge?: string;
  badgeClass?: string;
  meta?: string;
  /** Liens utiles : prestataire, contenu signale... */
  links?: { label: string; link: string[] }[];
  serviceId?: string;
  providerId?: string;
}

/** Indicateur du tableau de bord. */
interface Stat {
  id: string;
  title: string;
  value: string;
  hint?: string;
  icon: IconName;
  tone: string;
  link?: string;
}

const titles: Record<Section, string> = {
  dashboard: 'ad.dashboard',
  users: 'ad.users',
  services: 'ad.services',
  bookings: 'ad.bookings',
  reviews: 'ad.reviews',
  reports: 'ad.reports',
};
const REPORT_STATUS = {
  OPEN: { key: 'ad.rOpen', cls: 'OPEN' },
  RESOLVED: { key: 'ad.rResolved', cls: 'RESOLVED' },
  DISMISSED: { key: 'ad.rDismissed', cls: 'DISMISSED' },
} as const;
const PAY_CLASS: Record<PaymentStatus, string> = {
  PAID: 'COMPLETED',
  PENDING: 'SUBMITTED',
  FAILED: 'SUSPENDED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'CANCELLED',
};

const excerpt = (text: string | null, max = 70) =>
  !text ? '' : text.length > max ? text.slice(0, max - 1) + '…' : text;
const norm = (s: string | null | undefined) =>
  (s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

@Component({
  imports: [RouterLink, RouterLinkActive, Feedback, ReactiveFormsModule, FormsModule, TranslatePipe, Icon, DecimalPipe],
  styles: `
    .head { display: flex; align-items: flex-start; gap: 0.75rem; }
    .titles { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 0.35rem; }
    .titles h2 { margin: 0; font-size: 1.08rem; overflow-wrap: anywhere; }
    .details { margin: 0.7rem 0 0; overflow-wrap: anywhere; }
    .meta { margin: 0.35rem 0 0; }
    .links { display: flex; flex-wrap: wrap; gap: 0.4rem 1rem; margin-top: 0.6rem; font-size: 0.88rem; font-weight: 650; }
    .actions { margin-top: 1rem; }
    .list { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr)); align-items: start; }
    .list .card { margin: 0; }
    .stats { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(min(250px, 100%), 1fr)); }
    .stat-card { display: flex; align-items: center; gap: 1rem; margin: 0; transition: transform 0.15s ease, box-shadow 0.15s ease; --tone-bg: var(--c-primary-soft); --tone-fg: var(--c-primary); }
    .stat-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-lg); }
    .stat-card.tone-info { --tone-bg: var(--c-info-soft); --tone-fg: var(--c-info); }
    .stat-card.tone-accent { --tone-bg: var(--c-accent-soft); --tone-fg: var(--c-accent-dark); }
    .stat-card.tone-success { --tone-bg: var(--c-success-soft); --tone-fg: var(--c-success); }
    .stat-card.tone-danger { --tone-bg: var(--c-danger-soft); --tone-fg: var(--c-danger); }
    .stat-icon { flex: none; width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; background: var(--tone-bg); color: var(--tone-fg); }
    .stat-body { display: flex; flex-direction: column; gap: 0.1rem; min-width: 0; }
    .stat-card h2 { margin: 0; font-size: 0.9rem; color: var(--c-muted); font-weight: 650; letter-spacing: 0; }
    .stat-card .number { font-size: 2rem; font-weight: 800; letter-spacing: -0.03em; line-height: 1.1; }
    .stat-hint { font-size: 0.82rem; color: var(--c-muted); }
    .stat-link { margin-top: 0.25rem; font-size: 0.85rem; font-weight: 650; }
    .panels { display: grid; gap: 1rem; grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 1.25rem; }
    .panel { margin: 0; }
    .panel-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 0.6rem; }
    .panel-head h2 { margin: 0; font-size: 1.05rem; }
    .panel ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
    .panel li { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.6rem 0; border-top: 1px solid var(--c-border); }
    .panel li:first-child { border-top: 0; }
    .panel li .main { min-width: 0; display: flex; flex-direction: column; }
    .panel li strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .filters { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 1rem; margin-bottom: 1.25rem; }
    .filters label { min-width: 170px; margin: 0; }
    .filters .grow { flex: 1; min-width: 220px; }
    .count { margin: -0.5rem 0 1rem; }
    .decision { display: grid; gap: 0.6rem; margin-top: 0.9rem; }
    .decision textarea { min-height: 90px; }
    .table-wrap { overflow-x: auto; border: 1px solid var(--c-border); border-radius: var(--radius); background: var(--c-surface); }
    table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    th { text-align: start; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--c-muted); padding: 0.8rem 1rem; border-bottom: 1px solid var(--c-border); white-space: nowrap; }
    td { padding: 0.75rem 1rem; border-bottom: 1px solid var(--c-border); vertical-align: middle; }
    tr:last-child td { border-bottom: 0; }
    td.num { white-space: nowrap; font-weight: 700; }
    .person { display: flex; align-items: center; gap: 0.6rem; }
    .person .avatar { width: 34px; height: 34px; font-size: 0.8rem; }
    .nowrap { white-space: nowrap; }
    .reason-row td { background: var(--c-surface-2); }
    @media (max-width: 860px) { .panels { grid-template-columns: 1fr; } }
  `,
  template: `<section class="container">
    <nav class="tabs" [attr.aria-label]="'ad.nav' | t">
      @for (key of sections; track key) {
        <a [routerLink]="['/admin', key]" routerLinkActive="active">{{ titles[key] | t }}</a>
      }
    </nav>
    <h1>{{ titles[section] | t }}</h1>
    <app-feedback [state]="state" />

    <!-- ===================================================== tableau de bord -->
    @if (section === 'dashboard') {
      <div class="stats">
        @for (s of stats(); track s.id) {
          <article class="card stat-card" [class]="'card stat-card tone-' + s.tone">
            <span class="stat-icon" aria-hidden="true"><app-icon [name]="s.icon" [size]="26" /></span>
            <div class="stat-body">
              <h2>{{ s.title | t }}</h2>
              <span class="number">{{ s.value }}</span>
              @if (s.hint) { <span class="stat-hint">{{ s.hint }}</span> }
              @if (s.link) {
                <a class="stat-link" [routerLink]="s.link">{{ 'ad.seeAll' | t }} <span class="flip">→</span></a>
              }
            </div>
          </article>
        }
      </div>
      <div class="panels">
        <article class="card panel">
          <div class="panel-head">
            <h2>{{ 'ad.latestReports' | t }}</h2>
            <a routerLink="/admin/reports">{{ 'ad.seeAll' | t }}</a>
          </div>
          <ul>
            @for (r of openReports(); track r.id) {
              <li>
                <span class="main">
                  <strong dir="auto">{{ r.title }}</strong>
                  <span class="muted small" dir="auto">{{ r.details }}</span>
                </span>
                <span class="badge OPEN">{{ 'ad.rOpen' | t }}</span>
              </li>
            } @empty {
              <li class="muted">{{ 'ad.noOpenReports' | t }}</li>
            }
          </ul>
        </article>
        <article class="card panel">
          <div class="panel-head">
            <h2>{{ 'ad.latestBookings' | t }}</h2>
            <a routerLink="/admin/bookings">{{ 'ad.seeAll' | t }}</a>
          </div>
          <ul>
            @for (b of bookings().slice(0, 5); track b.id) {
              <li>
                <span class="main">
                  <strong dir="auto">{{ b.title }}</strong>
                  <span class="muted small">{{ name(b.customerId) }} → {{ name(b.providerId) }} · {{ b.price | number: '1.0-3' }} DT</span>
                </span>
                <span class="badge" [class]="payClass(b)">{{ payLabel(b) | t }}</span>
              </li>
            } @empty {
              <li class="muted">{{ 'ad.none' | t }}</li>
            }
          </ul>
        </article>
      </div>
    }

    <!-- ===================================================== utilisateurs -->
    @if (section === 'users') {
      <div class="filters">
        <label class="grow">{{ 'ad.search' | t }}
          <input type="search" [ngModel]="q()" (ngModelChange)="q.set($event)" [placeholder]="'ad.searchUserPh' | t" />
        </label>
        <label>{{ 'ad.role' | t }}
          <select [ngModel]="role()" (ngModelChange)="role.set($event)">
            <option value="">{{ 'ad.all' | t }}</option>
            <option value="CUSTOMER">{{ 'role.CUSTOMER' | t }}</option>
            <option value="PROVIDER">{{ 'role.PROVIDER' | t }}</option>
            <option value="ADMIN">{{ 'role.ADMIN' | t }}</option>
          </select>
        </label>
        <label>{{ 'ad.state' | t }}
          <select [ngModel]="status()" (ngModelChange)="status.set($event)">
            <option value="">{{ 'ad.all' | t }}</option>
            <option value="ACTIVE">{{ 'ad.userActive' | t }}</option>
            <option value="SUSPENDED">{{ 'ad.userSuspended' | t }}</option>
          </select>
        </label>
      </div>
      <p class="count muted small">{{ 'ad.count' | t: { n: filteredUsers().length } }}</p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{{ 'ad.colName' | t }}</th>
              <th>{{ 'ad.colEmail' | t }}</th>
              <th>{{ 'ad.role' | t }}</th>
              <th>{{ 'search.city' | t }}</th>
              <th>{{ 'ad.colJoined' | t }}</th>
              <th>{{ 'ad.state' | t }}</th>
              <th>{{ 'ad.colActions' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (u of filteredUsers(); track u.id) {
              <tr>
                <td>
                  <span class="person">
                    <span class="avatar" aria-hidden="true">{{ initials(u) }}</span>
                    <strong>{{ u.firstName }} {{ u.lastName }}</strong>
                  </span>
                </td>
                <td>{{ u.email }}</td>
                <td><span class="badge accent">{{ 'role.' + u.role | t }}</span></td>
                <td>{{ u.city || '—' }}</td>
                <td class="nowrap">{{ date(u.createdAt) }}</td>
                <td><span class="badge" [class]="u.status">{{ (u.status === 'ACTIVE' ? 'ad.userActive' : 'ad.userSuspended') | t }}</span></td>
                <td class="nowrap">
                  @if (u.role === 'PROVIDER') {
                    <a class="small" [routerLink]="['/providers', u.id]">{{ 'ad.profile' | t }}</a>
                  }
                  @if (u.role !== 'ADMIN' && selected() !== u.id) {
                    <button class="btn secondary small" (click)="select(u.id)">
                      {{ (u.status === 'ACTIVE' ? 'ad.suspend' : 'ad.activate') | t }}
                    </button>
                  }
                </td>
              </tr>
              @if (selected() === u.id) {
                <tr class="reason-row">
                  <td colspan="7">
                    <div class="decision">
                      <label>{{ 'ad.reason' | t }}<textarea [formControl]="reason" maxlength="1000"></textarea></label>
                      <div class="row">
                        <button class="btn" [disabled]="reason.invalid || state.loading()" (click)="patch('users/' + u.id, { enabled: u.status !== 'ACTIVE' })">
                          {{ (u.status === 'ACTIVE' ? 'ad.suspend' : 'ad.activate') | t }}
                        </button>
                        <button class="btn ghost" type="button" (click)="selected.set('')">{{ 'common.cancel' | t }}</button>
                      </div>
                    </div>
                  </td>
                </tr>
              }
            } @empty {
              <tr><td colspan="7" class="muted">{{ 'ad.none' | t }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    }

    <!-- ===================================================== reservations et paiements -->
    @if (section === 'bookings') {
      <div class="filters">
        <label class="grow">{{ 'ad.search' | t }}
          <input type="search" [ngModel]="q()" (ngModelChange)="q.set($event)" [placeholder]="'ad.searchBookingPh' | t" />
        </label>
        <label>{{ 'ad.colPayment' | t }}
          <select [ngModel]="status()" (ngModelChange)="status.set($event)">
            <option value="">{{ 'ad.all' | t }}</option>
            <option value="PAID">{{ 'ad.pay.PAID' | t }}</option>
            <option value="PENDING">{{ 'ad.pay.PENDING' | t }}</option>
            <option value="NONE">{{ 'ad.pay.NONE' | t }}</option>
          </select>
        </label>
      </div>
      <p class="count muted small">
        {{ 'ad.count' | t: { n: filteredBookings().length } }} · {{ 'ad.revenue' | t }} : <strong>{{ revenue().total | number: '1.0-3' }} DT</strong>
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{{ 'ad.colService' | t }}</th>
              <th>{{ 'ad.colCustomer' | t }}</th>
              <th>{{ 'ad.colProvider' | t }}</th>
              <th>{{ 'ad.colAmount' | t }}</th>
              <th>{{ 'ad.colDate' | t }}</th>
              <th>{{ 'ad.colBooking' | t }}</th>
              <th>{{ 'ad.colPayment' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (b of filteredBookings(); track b.id) {
              <tr>
                <td><strong dir="auto">{{ b.title }}</strong></td>
                <td>{{ name(b.customerId) }}</td>
                <td><a [routerLink]="['/providers', b.providerId]">{{ name(b.providerId) }}</a></td>
                <td class="num">{{ b.price | number: '1.0-3' }} DT</td>
                <td class="nowrap">{{ b.date ? date(b.date) : '—' }}</td>
                <td><span class="badge" [class]="b.status">{{ 'status.booking.' + b.status | t }}</span></td>
                <td class="nowrap">
                  <span class="badge" [class]="payClass(b)">{{ payLabel(b) | t }}</span>
                  @if (b.paymentStatus === 'PAID' && b.paidAmount !== null) {
                    <span class="muted small"> {{ b.paidAmount | number: '1.2-2' }} {{ b.paidCurrency?.toUpperCase() }}
                      @if (b.paidAt) { · {{ date(b.paidAt) }} }</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="muted">{{ 'ad.none' | t }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    }

    <!-- ===================================================== services / avis / signalements -->
    @if (section === 'services' || section === 'reviews' || section === 'reports') {
      <div class="filters">
        @if (section === 'services') {
          <label class="grow">{{ 'ad.search' | t }}
            <input type="search" [ngModel]="q()" (ngModelChange)="q.set($event)" [placeholder]="'ad.searchServicePh' | t" />
          </label>
          <label>{{ 'ad.state' | t }}
            <select [ngModel]="status()" (ngModelChange)="status.set($event)">
              <option value="">{{ 'ad.all' | t }}</option>
              <option value="ACTIVE">{{ 'status.service.ACTIVE' | t }}</option>
              <option value="INACTIVE">{{ 'status.service.INACTIVE' | t }}</option>
              <option value="SUSPENDED">{{ 'status.service.SUSPENDED' | t }}</option>
            </select>
          </label>
          <label>{{ 'search.category' | t }}
            <select [ngModel]="category()" (ngModelChange)="category.set($event)">
              <option value="">{{ 'ad.all' | t }}</option>
              @for (c of categories(); track c) { <option [value]="c">{{ 'cat.' + c | t }}</option> }
            </select>
          </label>
        }
        @if (section === 'reviews') {
          <label>{{ 'ad.visibility' | t }}
            <select [ngModel]="status()" (ngModelChange)="status.set($event)">
              <option value="">{{ 'ad.all' | t }}</option>
              <option value="VISIBLE">{{ 'ad.visible' | t }}</option>
              <option value="HIDDEN">{{ 'ad.hidden' | t }}</option>
            </select>
          </label>
        }
        @if (section === 'reports') {
          <label>{{ 'ad.state' | t }}
            <select [ngModel]="status()" (ngModelChange)="status.set($event)">
              <option value="">{{ 'ad.all' | t }}</option>
              <option value="OPEN">{{ 'ad.rOpen' | t }}</option>
              <option value="DONE">{{ 'ad.rDone' | t }}</option>
            </select>
          </label>
        }
      </div>
      @if (section === 'reports' && target) {
        <p class="alert info">
          {{ 'ad.filteredTitle' | t }}
          <a routerLink="/admin/reports" [queryParams]="{}">{{ 'ad.showAllReports' | t }}</a>
        </p>
      }
      <p class="count muted small">{{ 'ad.count' | t: { n: rows().length } }}</p>
      <div class="list">
        @for (r of rows(); track r.id) {
          <article class="card">
            <div class="head">
              <div class="titles">
                @if (r.kicker) { <span class="badge accent">{{ r.kicker | t }}</span> }
                <h2 dir="auto">{{ r.title }}</h2>
              </div>
              @if (r.badge) { <span class="badge" [class]="r.badgeClass">{{ r.badge | t }}</span> }
            </div>
            @if (r.details) { <p class="details" dir="auto">{{ r.details }}</p> }
            @if (r.meta) { <p class="meta muted small">{{ r.meta }}</p> }
            @if (r.links?.length) {
              <p class="links">
                @for (l of r.links; track l.label) { <a [routerLink]="l.link">{{ l.label }} <span class="flip">→</span></a> }
              </p>
            }
            @if (r.action) {
              <div class="actions">
                @if (selected() === r.id) {
                  <div class="decision">
                    <label>{{ 'ad.reason' | t }}<textarea [formControl]="reason" maxlength="1000"></textarea></label>
                    <div class="row">
                      <button class="btn" [disabled]="reason.invalid || state.loading()" (click)="save(r)">{{ r.action | t }}</button>
                      @if (section === 'reports') {
                        <button class="btn secondary" [disabled]="reason.invalid || state.loading()" (click)="save(r, true)">
                          {{ 'ad.dismiss' | t }}
                        </button>
                        @if (r.serviceId) {
                          <button class="btn danger" [disabled]="reason.invalid || state.loading()" (click)="patch('services/' + r.serviceId, { enabled: false })">
                            {{ 'ad.suspendService' | t }}
                          </button>
                          <button class="btn danger" [disabled]="reason.invalid || state.loading()" (click)="patch('users/' + r.providerId, { enabled: false })">
                            {{ 'ad.suspendProvider' | t }}
                          </button>
                        }
                      }
                      <button class="btn ghost" type="button" (click)="selected.set('')">{{ 'common.cancel' | t }}</button>
                    </div>
                  </div>
                } @else {
                  <button class="btn secondary" (click)="select(r.id)">{{ r.action | t }}</button>
                }
              </div>
            }
          </article>
        } @empty {
          @if (!state.loading()) {
            <div class="card empty">{{ 'ad.none' | t }}</div>
          }
        }
      </div>
    }
  </section>`,
})
export class AdminPage {
  readonly titles = titles;
  readonly sections = Object.keys(titles) as Section[];
  private readonly route = inject(ActivatedRoute);
  readonly section: Section = this.route.snapshot.data['section'];
  /** Identifiant d'un contenu : n'afficher que les signalements qui le concernent (lien depuis une notification). */
  private readonly query = toSignal(this.route.queryParamMap);
  get target(): string {
    return this.query()?.get('target') ?? '';
  }
  private readonly http = inject(HttpClient);
  private readonly i18n = inject(I18n);
  private readonly api = environment.apiUrl + '/admin/';
  readonly state = new PageState();
  readonly selected = signal('');
  readonly reason = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(1000)],
  });

  // Filtres (texte libre, statut, role, categorie)
  readonly q = signal('');
  readonly status = signal('');
  readonly role = signal('');
  readonly category = signal('');

  // Donnees chargees
  readonly metrics = signal<Record<string, number>>({});
  readonly users = signal<User[]>([]);
  readonly services = signal<Service[]>([]);
  readonly bookings = signal<AdminBooking[]>([]);
  readonly reviews = signal<Review[]>([]);
  readonly reports = signal<Report[]>([]);

  private readonly usersById = computed(() => new Map(this.users().map((u) => [u.id, u])));
  private readonly servicesById = computed(() => new Map(this.services().map((s) => [s.id, s])));
  private readonly bookingsById = computed(() => new Map(this.bookings().map((b) => [b.id, b])));

  readonly categories = computed(() => [...new Set(this.services().map((s) => s.category))].sort() as ServiceCategory[]);

  readonly revenue = computed(() => {
    const paid = this.bookings().filter((b) => b.paymentStatus === 'PAID');
    return { total: paid.reduce((sum, b) => sum + (b.price ?? 0), 0), count: paid.length };
  });

  readonly stats = computed<Stat[]>(() => {
    this.i18n.lang();
    const m = this.metrics();
    const users = this.users();
    const services = this.services();
    const activeUsers = users.filter((u) => u.status === 'ACTIVE').length;
    const activeServices = services.filter((s) => s.status === 'ACTIVE').length;
    const rev = this.revenue();
    return [
      { id: 'revenue', title: 'ad.revenue', value: this.fmt(rev.total) + ' DT', hint: tr('ad.revenueHint', { n: rev.count }), icon: 'chart', tone: 'success', link: '/admin/bookings' },
      { id: 'openReports', title: 'ad.m.openReports', value: String(m['openReports'] ?? 0), icon: 'flag', tone: 'danger', link: '/admin/reports' },
      { id: 'users', title: 'ad.m.users', value: String(users.length), hint: tr('ad.split', { a: activeUsers, s: users.length - activeUsers }), icon: 'users', tone: 'info', link: '/admin/users' },
      { id: 'services', title: 'ad.m.services', value: String(services.length), hint: tr('ad.splitServices', { a: activeServices, s: services.length - activeServices }), icon: 'wrench', tone: 'primary', link: '/admin/services' },
      { id: 'bookings', title: 'ad.m.bookings', value: String(m['bookings'] ?? this.bookings().length), icon: 'calendar', tone: 'success' },
      { id: 'requests', title: 'ad.m.requests', value: String(m['requests'] ?? 0), icon: 'inbox', tone: 'accent' },
      { id: 'offers', title: 'ad.m.offers', value: String(m['offers'] ?? 0), icon: 'briefcase', tone: 'primary' },
      { id: 'reviews', title: 'ad.m.reviews', value: String(m['reviews'] ?? 0), icon: 'star', tone: 'accent', link: '/admin/reviews' },
    ];
  });

  readonly openReports = computed(() =>
    this.reports()
      .filter((r) => r.status === 'OPEN')
      .slice(0, 5)
      .map((r) => ({ id: r.id, title: this.reportTitle(r), details: excerpt(r.reason, 60) })),
  );

  readonly filteredUsers = computed(() => {
    const q = norm(this.q());
    return this.users()
      .filter((u) => !this.role() || u.role === this.role())
      .filter((u) => !this.status() || u.status === this.status())
      .filter((u) => !q || norm(`${u.firstName} ${u.lastName} ${u.email} ${u.city}`).includes(q))
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  });

  readonly filteredBookings = computed(() => {
    const q = norm(this.q());
    return this.bookings()
      .filter((b) => !this.status() || (this.status() === 'NONE' ? !b.paymentStatus || b.paymentStatus !== 'PAID' && b.paymentStatus !== 'PENDING' : b.paymentStatus === this.status()))
      .filter((b) => !q || norm(`${b.title} ${this.name(b.customerId)} ${this.name(b.providerId)}`).includes(q));
  });

  /** Cartes des sections services, avis et signalements. */
  readonly rows = computed<Row[]>(() => {
    this.i18n.lang();
    const q = norm(this.q());
    switch (this.section) {
      case 'services':
        return this.services()
          .filter((s) => !this.status() || s.status === this.status())
          .filter((s) => !this.category() || s.category === this.category())
          .filter((s) => !q || norm(`${s.title} ${s.city} ${this.name(s.providerId)}`).includes(q))
          .sort((a, b) => Number(b.status === 'ACTIVE') - Number(a.status === 'ACTIVE'))
          .map((s) => ({
            id: s.id,
            title: s.title,
            details: excerpt(s.description, 140),
            kicker: 'cat.' + s.category,
            badge: 'status.service.' + s.status,
            badgeClass: s.status,
            meta: [s.city, tr('ad.by', { name: this.name(s.providerId) })].join(' · '),
            links: [{ label: tr('ad.seeProvider'), link: ['/providers', s.providerId] }],
            enabled: s.status !== 'ACTIVE',
            action: s.status === 'ACTIVE' ? 'ad.suspend' : 'ad.activate',
          }));
      case 'reviews':
        return this.reviews()
          .filter((r) => !this.status() || (this.status() === 'HIDDEN') === r.hidden)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map((r) => {
            const booking = this.bookingsById().get(r.bookingId);
            const service = r.serviceId ? this.servicesById().get(r.serviceId) : undefined;
            return {
              id: r.id,
              title: '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating) + '  ' + r.rating + '/5',
              details: r.comment ?? '',
              kicker: 'ad.reviewKicker',
              badge: r.hidden ? 'ad.hidden' : 'ad.visible',
              badgeClass: r.hidden ? 'SUSPENDED' : 'ACTIVE',
              meta: [
                booking ? tr('ad.by', { name: this.name(booking.customerId) }) : '',
                tr('ad.about', { name: service?.title ?? booking?.title ?? this.name(r.providerId) }),
                this.date(r.createdAt),
              ].filter(Boolean).join(' · '),
              links: [{ label: tr('ad.seeProvider'), link: ['/providers', r.providerId] }],
              enabled: r.hidden,
              action: r.hidden ? 'ad.show' : 'ad.hide',
            };
          });
      case 'reports':
        return this.reports()
          .filter((r) => !this.target || r.targetId === this.target)
          .filter((r) => !this.status() || (this.status() === 'OPEN') === (r.status === 'OPEN'))
          .sort((a, b) => Number(b.status === 'OPEN') - Number(a.status === 'OPEN') || b.createdAt.localeCompare(a.createdAt))
          .map((r) => {
            const isService = r.targetType === 'SERVICE';
            const service = isService ? this.servicesById().get(r.targetId) : undefined;
            const review = isService ? undefined : this.reviews().find((x) => x.id === r.targetId);
            const status = REPORT_STATUS[r.status];
            const link = service ? ['/services', service.id] : review ? ['/providers', review.providerId] : null;
            return {
              id: r.id,
              kicker: isService ? 'ad.reportService' : 'ad.reportReview',
              title: this.reportTitle(r),
              details: r.reason,
              badge: status.key,
              badgeClass: status.cls,
              meta: [
                tr('ad.reportedBy', { name: this.name(r.reporterId) }),
                tr('ad.reportedOn', { date: this.date(r.createdAt) }),
                r.decision ? tr('ad.decision', { text: r.decision }) : '',
                service || review ? '' : tr('ad.deleted'),
              ].filter(Boolean).join(' · '),
              links: link ? [{ label: tr('ad.openContent'), link }] : [],
              action: r.status === 'OPEN' ? 'ad.resolve' : undefined,
              serviceId: r.status === 'OPEN' && service ? service.id : undefined,
              providerId: r.status === 'OPEN' && service ? service.providerId : undefined,
            } satisfies Row;
          });
      default:
        return [];
    }
  });

  constructor() {
    effect(() => {
      this.query();
      this.load();
    });
  }

  date(iso: string | null | undefined): string {
    return iso ? new Date(iso).toLocaleDateString(this.i18n.locale()) : '—';
  }
  private fmt(n: number): string {
    return n.toLocaleString(this.i18n.locale(), { maximumFractionDigits: 3 });
  }
  name(id: string | null | undefined): string {
    const u = id ? this.usersById().get(id) : undefined;
    return u ? `${u.firstName} ${u.lastName}` : '—';
  }
  initials(u: User): string {
    return `${u.firstName?.[0] ?? ''}${u.lastName?.[0] ?? ''}`.toUpperCase();
  }
  payLabel(b: AdminBooking): string {
    return b.paymentStatus ? 'ad.pay.' + b.paymentStatus : 'ad.pay.NONE';
  }
  payClass(b: AdminBooking): string {
    return b.paymentStatus ? PAY_CLASS[b.paymentStatus] : 'CANCELLED';
  }
  private reportTitle(r: Report): string {
    if (r.targetType === 'SERVICE') {
      return this.servicesById().get(r.targetId)?.title ?? tr('ad.missing', { id: r.targetId.slice(-6) });
    }
    const review = this.reviews().find((x) => x.id === r.targetId);
    return review ? `« ${excerpt(review.comment) || '—'} » (${review.rating}/5)` : tr('ad.missing', { id: r.targetId.slice(-6) });
  }

  select(id: string) {
    this.reason.reset();
    this.selected.set(id);
  }

  /** Charge seulement ce dont la section a besoin (les noms viennent de la liste des utilisateurs). */
  load() {
    const get = <T>(path: string, needed: boolean, empty: T): Observable<T> =>
      needed ? this.http.get<T>(this.api + path) : of(empty);
    const s = this.section;
    this.state.run(
      forkJoin({
        metrics: get<Record<string, number>>('dashboard', s === 'dashboard', {}),
        users: get<User[]>('users', true, []),
        services: get<Service[]>('services', s !== 'users', []),
        // Tolere un backend plus ancien sans /admin/bookings : le reste de la page s'affiche quand meme.
        bookings: get<AdminBooking[]>('bookings', s === 'dashboard' || s === 'bookings' || s === 'reviews', []).pipe(
          catchError(() => of([] as AdminBooking[])),
        ),
        reviews: get<Review[]>('reviews', s === 'reviews' || s === 'reports', []),
        reports: get<Report[]>('reports', s === 'dashboard' || s === 'reports', []),
      }),
      (d) => {
        this.metrics.set(d.metrics);
        this.users.set(d.users);
        this.services.set(d.services);
        this.bookings.set(d.bookings);
        this.reviews.set(d.reviews);
        this.reports.set(d.reports);
      },
    );
  }

  /** Decision d'administration (suspendre / activer un compte ou un service), puis rechargement. */
  patch(path: string, body: Record<string, unknown>) {
    this.state.run(
      this.http.patch(this.api + path, { ...body, reason: this.reason.value }),
      () => {
        this.selected.set('');
        this.load();
      },
      tr('ad.msgSaved'),
    );
  }

  save(row: Row, dismiss = false) {
    const decision = this.section === 'reports' ? { status: dismiss ? 'DISMISSED' : 'RESOLVED' } : { enabled: row.enabled };
    this.patch(this.section + '/' + row.id, decision);
  }
}
