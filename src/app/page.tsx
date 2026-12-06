'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { businessConfig } from '@/lib/businessConfig';
import { getAvailableTimeSlots, minutesToTime, timeToMinutes } from '@/lib/timeSlots';
import {
  Calendar,
  Clock,
  User,
  Sparkles,
  CheckCircle2,
  MapPin,
  Phone,
  MessageCircle,
  ExternalLink,
  Check,
  Receipt,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';
import { format, addDays } from 'date-fns';
import { es } from 'date-fns/locale';

const STORE_ID = process.env.NEXT_PUBLIC_STORE_ID || 'manicure-kiara';

interface Service {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  price: number;
}

interface Staff {
  id: string;
  name: string;
  role: string;
}

interface UpcomingDay {
  dateStr: string;
  dayName: string;
  dayNumber: string;
  monthName: string;
  isClosed: boolean;
}

export default function BookingPage() {
  const primaryColor = businessConfig.theme.primaryColor || '#e11d48';

  const [services, setServices] = useState<Service[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [upcomingDays, setUpcomingDays] = useState<UpcomingDay[]>([]);

  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);

  useEffect(() => {
    const today = new Date();
    setSelectedDate(format(today, 'yyyy-MM-dd'));

    const days = Array.from({ length: 14 }, (_, i) => {
      const date = addDays(today, i);
      return {
        dateStr: format(date, 'yyyy-MM-dd'),
        dayName: format(date, 'EEE', { locale: es }),
        dayNumber: format(date, 'dd'),
        monthName: format(date, 'MMM', { locale: es }),
        isClosed: businessConfig.schedule.closedDays.includes(date.getDay()),
      };
    });
    setUpcomingDays(days);

    async function loadInitialData() {
      const [servicesRes, staffRes] = await Promise.all([
        supabase
          .from('services')
          .select('*')
          .eq('store_id', STORE_ID)
          .eq('active', true)
          .order('price', { ascending: true }),
        supabase
          .from('staff')
          .select('*')
          .eq('store_id', STORE_ID)
          .eq('active', true),
      ]);

      if (servicesRes.error) console.warn('Aviso servicios:', servicesRes.error.message);
      if (staffRes.error) console.warn('Aviso staff:', staffRes.error.message);

      if (servicesRes.data) setServices(servicesRes.data);
      if (staffRes.data) setStaffList(staffRes.data);
      setLoading(false);
    }
    loadInitialData();
  }, []);

  useEffect(() => {
    async function fetchSlots() {
      if (!selectedService || !selectedStaff || !selectedDate) return;
      setLoadingSlots(true);
      setSelectedTime(null);

      const { data: appointments } = await supabase
        .from('appointments')
        .select('start_time, end_time')
        .eq('store_id', STORE_ID)
        .eq('staff_id', selectedStaff.id)
        .eq('appointment_date', selectedDate)
        .neq('status', 'cancelled');

      const slots = getAvailableTimeSlots(
        selectedDate,
        selectedService.duration_minutes,
        appointments || []
      );

      setAvailableSlots(slots);
      setLoadingSlots(false);
    }

    fetchSlots();
  }, [selectedService, selectedStaff, selectedDate]);

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedService || !selectedStaff || !selectedDate || !selectedTime || !clientName || !clientPhone) return;

    setSubmitting(true);

    const startMinutes = timeToMinutes(selectedTime);
    const endTime = minutesToTime(startMinutes + selectedService.duration_minutes);

    const { error } = await supabase.from('appointments').insert({
      store_id: STORE_ID,
      service_id: selectedService.id,
      staff_id: selectedStaff.id,
      client_name: clientName.trim(),
      client_phone: clientPhone.trim(),
      appointment_date: selectedDate,
      start_time: selectedTime,
      end_time: endTime,
      status: 'confirmed',
    });

    setSubmitting(false);

    if (error) {
      alert('Hubo un error al reservar tu turno. Probá de nuevo.');
    } else {
      setBookingConfirmed(true);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-rose-50/40 text-slate-600 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: `${primaryColor} transparent ${primaryColor} ${primaryColor}` }}
          />
          <span className="text-sm font-medium animate-pulse">Cargando agenda del estudio...</span>
        </div>
      </div>
    );
  }

  if (bookingConfirmed && selectedService && selectedStaff) {
    const whatsappMessage = encodeURIComponent(
      `Hola ${businessConfig.name}! Acabo de reservar un turno de uñas:\n• Servicio: ${selectedService.name}\n• Manicura: ${selectedStaff.name}\n• Día: ${selectedDate}\n• Hora: ${selectedTime} hs\n• Nombre: ${clientName}`
    );

    return (
      <div className="min-h-screen bg-rose-50/40 text-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border-2 border-slate-900 shadow-lg rounded-3xl p-7 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border-2 border-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">¡Turno Reservado!</h1>
            <p className="text-slate-600 text-sm mt-1">
              Te esperamos en <span className="text-slate-900 font-semibold">{businessConfig.name}</span>.
            </p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 text-left space-y-2.5 text-sm border-2 border-slate-900">
            <div className="flex justify-between">
              <span className="text-slate-500">Tratamiento:</span>
              <span className="font-semibold text-slate-900">{selectedService.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Manicura:</span>
              <span className="font-semibold text-slate-900">{selectedStaff.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Fecha y Hora:</span>
              <span className="font-bold" style={{ color: primaryColor }}>
                {selectedDate} — {selectedTime} hs
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-300">
              <span className="text-slate-500">Valor estimado:</span>
              <span className="font-bold text-slate-900">
                {businessConfig.currency}{selectedService.price.toLocaleString()}
              </span>
            </div>
          </div>

          <a
            href={`https://wa.me/${businessConfig.whatsapp}?text=${whatsappMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 border-2 border-slate-900 text-white font-semibold text-sm shadow-sm transition"
          >
            <MessageCircle className="w-4 h-4" />
            Enviar comprobante por WhatsApp
          </a>

          <button
            onClick={() => {
              setBookingConfirmed(false);
              setSelectedService(null);
              setSelectedStaff(null);
              setSelectedTime(null);
            }}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline underline-offset-4"
          >
            Sacar otro turno
          </button>
        </div>
      </div>
    );
  }

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${businessConfig.name} ${businessConfig.address}`
  )}`;

  const openHourStr = `${String(businessConfig.schedule.openHour).padStart(2, '0')}:00`;
  const closeHourStr = `${String(businessConfig.schedule.closeHour).padStart(2, '0')}:00`;

  return (
    <div className="min-h-screen bg-rose-50/40 text-slate-900 flex flex-col">
      {/* Barra superior */}
      <div className="bg-white/95 backdrop-blur-md border-b-2 border-slate-900 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-3 h-3 rounded-full border border-slate-900 shrink-0"
              style={{ backgroundColor: primaryColor }}
            />
            <span className="text-sm font-extrabold text-slate-900 truncate">
              {businessConfig.name}
            </span>
          </div>
          <a
            href="/admin"
            className="text-xs font-bold px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border-2 border-slate-900 text-slate-900 transition"
          >
            Panel Estudio
          </a>
        </div>
      </div>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-6 pb-16 space-y-6 flex-1">
        {/* Header tarjeta de presentación */}
        <section className="bg-white border-2 border-slate-900 rounded-3xl p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-slate-900 flex items-center justify-center text-white text-2xl sm:text-3xl font-extrabold shrink-0 shadow-sm"
                style={{ backgroundColor: primaryColor }}
              >
                {businessConfig.name.charAt(0).toUpperCase()}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    {businessConfig.name}
                  </h1>
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-600">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Agenda Abierta
                  </span>
                </div>

                {businessConfig.tagline && (
                  <p className="text-sm text-slate-600 font-medium mt-1">
                    {businessConfig.tagline}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-slate-600 mt-2.5">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                    {businessConfig.address}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                    {openHourStr} a {closeHourStr} hs
                  </span>
                </div>
              </div>
            </div>

            <div className="flex sm:flex-col gap-2 shrink-0">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-slate-900 text-slate-900 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Cómo llegar
              </a>
              {businessConfig.whatsapp && (
                <a
                  href={`https://wa.me/${businessConfig.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-bold px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-2 border-emerald-700 transition"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </section>

        {/* Grilla principal de 2 columnas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Paso 1: Tratamientos */}
            <section className="bg-white border-2 border-slate-900 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  <Sparkles className="w-4 h-4" style={{ color: primaryColor }} />
                  <span>1. Elegí el tratamiento</span>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {services.length} servicios
                </span>
              </div>

              <div className="grid gap-3">
                {services.map((service) => {
                  const isSelected = selectedService?.id === service.id;
                  return (
                    <button
                      key={service.id}
                      onClick={() => setSelectedService(service)}
                      style={
                        isSelected
                          ? { backgroundColor: `${primaryColor}12` }
                          : undefined
                      }
                      className={`text-left p-4 rounded-2xl border-2 border-slate-900 transition-all flex items-center justify-between gap-4 ${
                        isSelected
                          ? 'shadow-md ring-2 ring-slate-900/20'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-base text-slate-900">{service.name}</h3>
                          {isSelected && (
                            <span
                              className="w-5 h-5 rounded-full border border-slate-900 flex items-center justify-center text-white"
                              style={{ backgroundColor: primaryColor }}
                            >
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>

                        {service.description && (
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {service.description}
                          </p>
                        )}

                        <div className="pt-1">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 border border-slate-400 text-slate-700">
                            <Clock className="w-3 h-3 text-slate-600" />
                            {service.duration_minutes} min
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-lg font-extrabold text-slate-900">
                          {businessConfig.currency}{service.price.toLocaleString()}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Paso 2: Manicura */}
            <section
              className={`bg-white border-2 border-slate-900 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4 transition-opacity ${
                !selectedService ? 'opacity-50 pointer-events-none' : 'opacity-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  <User className="w-4 h-4" style={{ color: primaryColor }} />
                  <span>2. Elegí tu manicura</span>
                </div>
                {!selectedService && (
                  <span className="text-[11px] font-semibold text-slate-500">
                    Primero elegí un servicio
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {staffList.map((member) => {
                  const isSelected = selectedStaff?.id === member.id;
                  return (
                    <button
                      key={member.id}
                      onClick={() => setSelectedStaff(member)}
                      style={
                        isSelected
                          ? { backgroundColor: `${primaryColor}12` }
                          : undefined
                      }
                      className={`p-4 rounded-2xl border-2 border-slate-900 text-left transition-all flex items-center gap-3.5 ${
                        isSelected
                          ? 'shadow-md ring-2 ring-slate-900/20'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className="w-11 h-11 rounded-full border-2 border-slate-900 flex items-center justify-center font-bold text-base shrink-0"
                        style={{
                          backgroundColor: isSelected ? primaryColor : '#ffe4e6',
                          color: isSelected ? '#ffffff' : primaryColor,
                        }}
                      >
                        {member.name[0]}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{member.name}</div>
                        <div className="text-xs text-slate-600 truncate">{member.role}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Paso 3: Día y horario */}
            <section
              className={`bg-white border-2 border-slate-900 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4 transition-opacity ${
                !selectedService || !selectedStaff ? 'opacity-50 pointer-events-none' : 'opacity-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  <Calendar className="w-4 h-4" style={{ color: primaryColor }} />
                  <span>3. Elegí día y horario</span>
                </div>
                {(!selectedService || !selectedStaff) && (
                  <span className="text-[11px] font-semibold text-slate-500">
                    Elegí tratamiento y profesional
                  </span>
                )}
              </div>

              <div className="flex gap-2 overflow-x-auto pb-2">
                {upcomingDays.map((d) => {
                  const isSelected = selectedDate === d.dateStr;
                  return (
                    <button
                      key={d.dateStr}
                      disabled={d.isClosed}
                      onClick={() => setSelectedDate(d.dateStr)}
                      style={
                        isSelected && !d.isClosed
                          ? { backgroundColor: primaryColor }
                          : undefined
                      }
                      className={`min-w-[70px] py-3 px-2 rounded-2xl border-2 flex flex-col items-center transition-all ${
                        d.isClosed
                          ? 'opacity-35 cursor-not-allowed border-slate-400 bg-slate-100 text-slate-500'
                          : isSelected
                          ? 'border-slate-900 text-white font-bold shadow-sm'
                          : 'bg-white border-slate-900 hover:bg-slate-50 text-slate-900'
                      }`}
                    >
                      <span className="text-[11px] uppercase opacity-85">{d.dayName}</span>
                      <span className="text-lg font-extrabold my-0.5">{d.dayNumber}</span>
                      <span className="text-[10px] uppercase opacity-80">{d.monthName}</span>
                    </button>
                  );
                })}
              </div>

              {!selectedService || !selectedStaff ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-400 text-xs text-slate-500 text-center">
                  Seleccioná un tratamiento y una manicura para ver los turnos libres.
                </div>
              ) : loadingSlots ? (
                <div className="text-sm text-slate-500 py-4 text-center">Buscando horarios libres...</div>
              ) : availableSlots.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-900 text-sm text-slate-600 text-center">
                  No hay turnos disponibles para este día. Probá otra fecha.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                  {availableSlots.map((slot) => {
                    const isSelected = selectedTime === slot;
                    return (
                      <button
                        key={slot}
                        onClick={() => setSelectedTime(slot)}
                        style={
                          isSelected
                            ? { backgroundColor: primaryColor }
                            : undefined
                        }
                        className={`py-2.5 px-3 rounded-xl border-2 border-slate-900 text-sm font-bold transition-all ${
                          isSelected
                            ? 'text-white shadow-sm'
                            : 'bg-white text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        {slot} hs
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* COLUMNA DERECHA FIJA (5 cols): Ticket en vivo */}
          <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
            <form
              onSubmit={handleConfirmBooking}
              className="bg-white border-2 border-slate-900 rounded-3xl p-5 sm:p-6 shadow-md space-y-5"
            >
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3.5">
                <div className="flex items-center gap-2">
                  <Receipt className="w-5 h-5" style={{ color: primaryColor }} />
                  <h2 className="font-extrabold text-base text-slate-900">Tu Reserva</h2>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 border border-slate-900 text-slate-900">
                  En vivo
                </span>
              </div>

              <div className="bg-slate-50 border-2 border-slate-900 rounded-2xl p-4 space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Tratamiento</span>
                  <span className="font-bold text-slate-900 text-right">
                    {selectedService ? selectedService.name : '— Sin elegir —'}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Manicura</span>
                  <span className="font-bold text-slate-900">
                    {selectedStaff ? selectedStaff.name : '— Sin elegir —'}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Fecha y hora</span>
                  <span
                    className="font-bold"
                    style={{ color: selectedTime ? primaryColor : '#64748b' }}
                  >
                    {selectedTime ? `${selectedDate} · ${selectedTime} hs` : '— Sin elegir —'}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-2.5 border-t border-slate-300">
                  <span className="text-slate-700 font-bold">Total estimado</span>
                  <span className="text-lg font-extrabold text-slate-900">
                    {selectedService
                      ? `${businessConfig.currency}${selectedService.price.toLocaleString()}`
                      : `${businessConfig.currency}0`}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tu Nombre y Apellido
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!selectedTime}
                    placeholder="Ej: Sofía Martínez"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-slate-900 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/20 text-sm disabled:bg-slate-100 disabled:opacity-60 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tu WhatsApp (sin 0 ni 15)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-600 absolute left-3.5 top-3" />
                    <input
                      type="tel"
                      required
                      disabled={!selectedTime}
                      placeholder="Ej: 2473456789"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border-2 border-slate-900 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/20 text-sm disabled:bg-slate-100 disabled:opacity-60 transition"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedTime}
                style={{ backgroundColor: selectedTime ? primaryColor : '#94a3b8' }}
                className="w-full py-3.5 px-4 rounded-xl border-2 border-slate-900 hover:opacity-95 text-white font-bold text-sm shadow-sm transition disabled:cursor-not-allowed"
              >
                {submitting
                  ? 'Reservando turno...'
                  : selectedTime
                  ? `Confirmar Turno (${selectedTime} hs)`
                  : 'Completá los pasos para reservar'}
              </button>

              <div className="pt-2 border-t border-slate-200 space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Abonás en el estudio (Efectivo / Transferencia).</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Recordá asistir 5 min antes y con uñas sin esmalte previo si no pediste retirado.</span>
                </div>
              </div>
            </form>
          </aside>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t-2 border-slate-900 py-5 px-4 mt-auto">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
          <span className="font-bold text-slate-900">{businessConfig.name} · {businessConfig.address}</span>
          <span>Turnos online · Estudio de uñas</span>
        </div>
      </footer>
    </div>
  );
}