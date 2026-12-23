import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Search,
  ArrowRight,
  ShieldCheck,
  Clock,
  Armchair,
  TicketCheck,
  Bus,
  Route as RouteIcon,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import heroCoachImg from '../../assets/hero-coach.jpg';

const POPULAR_CORRIDORS = [
  {
    origin: 'Addis Ababa',
    destination: 'Bahir Dar',
    duration: '8h 30m',
    tag: 'Express Corridor',
  },
  {
    origin: 'Addis Ababa',
    destination: 'Hawassa',
    duration: '4h 15m',
    tag: 'High Frequency',
  },
  {
    origin: 'Bahir Dar',
    destination: 'Gondar',
    duration: '3h 00m',
    tag: 'Scenic North',
  },
  {
    origin: 'Addis Ababa',
    destination: 'Adama',
    duration: '1h 30m',
    tag: 'Shuttle Line',
  },
  {
    origin: 'Addis Ababa',
    destination: 'Jimma',
    duration: '6h 15m',
    tag: 'Direct Coach',
  },
  {
    origin: 'Hawassa',
    destination: 'Arba Minch',
    duration: '4h 45m',
    tag: 'Southern Link',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Search & Compare Trips',
    description:
      'Enter your departure city, destination, and travel date to inspect verified schedules, coach models, and transparent fares.',
    icon: Search,
  },
  {
    step: '02',
    title: 'Select Your Exact Seat',
    description:
      'Browse a live 2+2 coach seat map synced directly with active reservations so you can pick your preferred window or aisle seat.',
    icon: Armchair,
  },
  {
    step: '03',
    title: 'Board With Digital Reference',
    description:
      'Receive an instant 8-character booking reference for station payment confirmation and rapid boarding check-in.',
    icon: TicketCheck,
  },
];

const WHY_CHOOSE_US = [
  {
    title: 'Live Seat Synchronization',
    description:
      'Every online reservation and walk-in desk booking locks seats atomically at the database level—zero double-booking.',
    icon: ShieldCheck,
  },
  {
    title: 'Punctual Multi-Route Schedules',
    description:
      'Standardized departure and arrival timelines across intercity corridors with real-time trip status tracking.',
    icon: Clock,
  },
  {
    title: 'Modern Commercial Fleet',
    description:
      'Verified buses with clear seating capacities, plate registration, and regular operational readiness checks.',
    icon: Bus,
  },
  {
    title: 'Unified Station Operations',
    description:
      'Seamless coordination between online passenger bookings, station walk-in agents, and payment reconciliation.',
    icon: CheckCircle2,
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();

  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [travelDate, setTravelDate] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (origin.trim()) params.set('origin', origin.trim());
    if (destination.trim()) params.set('destination', destination.trim());
    if (travelDate) params.set('date', travelDate);

    const searchQuery = params.toString() ? `?${params.toString()}` : '';
    const targetPath = `/passenger/search${searchQuery}`;

    if (isAuthenticated && role === 'PASSENGER') {
      navigate(targetPath);
    } else if (isAuthenticated) {
      navigate(role === 'ADMIN' ? '/admin/trips' : '/agent/walk-in');
    } else {
      navigate('/login', {
        state: {
          from: { pathname: '/passenger/search', search: searchQuery },
          notice: 'Sign in with your passenger account to view live schedules and reserve seats.',
        },
      });
    }
  };

  const handleCorridorClick = (corridor) => {
    setOrigin(corridor.origin);
    setDestination(corridor.destination);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-50"
          style={{ backgroundImage: `url(${heroCoachImg})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/88 to-navy-900/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-navy-950/40" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
          <div className="max-w-2xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-skyaccent-400/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-skyaccent-400 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5" />
              Next-Generation Intercity Bus Ticketing &amp; Scheduling
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08]">
              Your Journey, <span className="text-skyaccent-400">Your Way.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-200/90 leading-relaxed max-w-xl">
              Discover scheduled intercity routes, pick your preferred seat on an interactive
              coach map, and manage reservations effortlessly from departure to arrival.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to={isAuthenticated ? '/passenger/search' : '/register'}>
                <Button size="lg" className="bg-brand-500 hover:bg-brand-600 shadow-lg shadow-brand-600/25">
                  {isAuthenticated ? 'Browse Live Trips' : 'Book Your First Trip'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              {!isAuthenticated && (
                <Link to="/login">
                  <Button
                    size="lg"
                    variant="secondary"
                    className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:border-white/30"
                  >
                    Sign In to Account
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Floating Trip Search Card */}
          <form
            onSubmit={handleSearch}
            className="mt-10 sm:mt-12 rounded-2xl bg-white p-4 sm:p-6 shadow-glass ring-1 ring-slate-900/10 text-slate-900"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] gap-4 items-end">
              <div>
                <label htmlFor="hero-origin" className="label-text">
                  Departure City
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-500" />
                  <input
                    id="hero-origin"
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="e.g. Addis Ababa"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="hero-destination" className="label-text">
                  Destination City
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-700" />
                  <input
                    id="hero-destination"
                    type="text"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder="e.g. Bahir Dar"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="hero-date" className="label-text">
                  Travel Date
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="hero-date"
                    type="date"
                    value={travelDate}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full lg:w-auto h-[42px]">
                <Search className="h-4 w-4" />
                Search Trips
              </Button>
            </div>
          </form>
        </div>
      </section>

      {/* Popular Destinations */}
      <section id="routes" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
              Featured Network
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900">
              Popular Intercity Corridors
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Select a corridor below to pre-fill your trip search and view live schedules.
            </p>
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Create passenger account
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {POPULAR_CORRIDORS.map((item) => (
            <button
              key={`${item.origin}-${item.destination}`}
              type="button"
              onClick={() => handleCorridorClick(item)}
              className="card-surface group p-5 text-left transition-all duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-elevated"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                  {item.tag}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Est. {item.duration}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-bold text-navy-900 text-base">
                  <span>{item.origin}</span>
                  <ArrowRight className="h-4 w-4 text-brand-500 transition-transform group-hover:translate-x-1" />
                  <span>{item.destination}</span>
                </div>
                <RouteIcon className="h-4 w-4 text-slate-300 group-hover:text-brand-500 transition-colors" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-slate-200/80 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
              Simple Process
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900">
              From Search to Boarding in Three Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-6 transition-all duration-200 hover:bg-white hover:shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-2xl font-extrabold text-slate-200">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-navy-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section id="why-us" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
              Platform Architecture
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900">
              Built for Reliability, Speed, and Passenger Confidence
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600">
              Every reservation, walk-in ticket, and payment is backed by role-based JWT security
              and transactional integrity—delivering commercial-grade reliability for passengers
              and transport operators alike.
            </p>
            <div className="pt-2">
              <Link to="/register">
                <Button variant="navy">
                  Get Started Now
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {WHY_CHOOSE_US.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="card-surface p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-navy-900">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>


    </PublicLayout>
  );
}
