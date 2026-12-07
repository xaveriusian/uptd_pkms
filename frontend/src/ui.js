export const control =
  "w-full min-w-0 box-border rounded-xl border border-line-strong bg-white px-3.5 py-[13px] text-base font-[450] text-ink outline-offset-1 placeholder:text-[#8b857a] focus:border-focus focus:outline-2 focus:outline-focus read-only:bg-[#f4efe4] read-only:text-[#3e4a44] disabled:bg-[#f4efe4] disabled:text-[#3e4a44]";

export const area = `${control} min-h-28 resize-y leading-normal`;

export const fieldLabel = "text-base font-[650] text-[#24302b]";

export const screen =
  "grid min-h-svh grid-cols-[minmax(280px,1.05fr)_minmax(320px,0.95fr)] bg-cream text-ink max-[860px]:grid-cols-1";

export const brand =
  "relative flex flex-col justify-end gap-[18px] overflow-hidden bg-[radial-gradient(circle_at_18%_12%,rgba(232,196,122,0.22),transparent_32%),linear-gradient(165deg,#16382c_0%,#0e241c_58%,#0a1a15_100%)] px-16 pt-14 pb-[72px] text-ivory after:absolute after:-right-20 after:-bottom-[120px] after:size-80 after:rounded-full after:border after:border-ivory/15 after:content-[''] max-[860px]:gap-3 max-[860px]:px-6 max-[860px]:pt-8 max-[860px]:pb-7 max-[860px]:after:hidden";

export const mark =
  "grid size-16 place-items-center rounded-[18px] bg-gold font-serif text-[22px] font-semibold tracking-[0.04em] text-forest";

export const markSm =
  "grid size-11 place-items-center rounded-[14px] bg-gold font-serif text-base font-semibold tracking-[0.04em] text-forest";

export const eyebrow = "mt-7 text-[13px] tracking-[0.22em] text-gold uppercase";

export const brandTitle =
  "m-0 max-w-[11ch] font-serif text-[clamp(40px,4.6vw,64px)] font-medium leading-[1.02] tracking-[-0.03em] text-ivory max-[860px]:max-w-none max-[860px]:text-4xl";

export const lede = "m-0 max-w-[34ch] text-[17px] leading-normal text-ivory/80";

export const panel = "grid place-items-center px-7 py-10 max-[860px]:px-4 max-[860px]:pt-6 max-[860px]:pb-10";

export const card =
  "flex w-full max-w-[400px] flex-col gap-[18px] rounded-[22px] border border-line bg-paper px-8 pt-9 pb-7 shadow-[0_24px_50px_rgba(22,36,31,0.08)] max-[860px]:px-5 max-[860px]:pt-7 max-[860px]:pb-[22px]";

export const cardTitle =
  "m-0 font-serif text-[34px] font-medium tracking-[-0.03em] text-forest";

export const cardText = "mt-1.5 mb-2 text-[15px] text-muted";

export const field = "flex flex-col gap-2 text-left text-sm font-semibold text-[#24302b]";

export const requiredMark = "ml-[0.2em] text-[#c43838]";

export const passwordRow = "flex gap-2 [&_input]:min-w-0 [&_input]:flex-1";

export const ghost =
  "shrink-0 cursor-pointer rounded-xl border border-line-strong bg-[#f7f3eb] px-3.5 font-[inherit] text-sm font-semibold text-[#24302b] hover:bg-[#efe8db]";

export const submit =
  "mt-1.5 cursor-pointer rounded-xl border-0 bg-[#1c4a3a] px-4 py-3.5 font-[inherit] text-base font-[650] tracking-[0.01em] text-ivory hover:bg-forest disabled:cursor-progress disabled:opacity-70";

export function notice(status) {
  const tone = status === "error" ? "text-[#8c2f2f]" : status === "success" || status === "ok" ? "text-[#1c4a3a]" : "";
  return `m-0 min-h-[1.4em] text-sm font-semibold ${tone}`;
}

export const appShell =
  "grid min-h-svh grid-cols-[248px_1fr] bg-cream text-ink max-[860px]:grid-cols-1";

export const sidebar =
  "flex flex-col gap-7 bg-[radial-gradient(circle_at_20%_0%,rgba(232,196,122,0.2),transparent_36%),linear-gradient(180deg,#16382c_0%,#0e241c_100%)] px-4 pt-6 pb-5 text-ivory max-[860px]:gap-4 max-[860px]:p-4";

export const lockup = "flex items-center gap-3 px-2";

export const lockupName = "block text-base text-ivory";

export const dashKicker = "m-0 text-[11px] tracking-[0.18em] text-gold uppercase";

export const sidenav = "flex flex-col gap-1 max-[860px]:flex-row max-[860px]:overflow-x-auto";

export const navButton =
  "cursor-pointer rounded-xl border-0 bg-transparent px-3 py-[11px] text-left font-[inherit] text-[15px] font-[650] text-ivory/80 hover:bg-ivory/8 aria-[current=page]:bg-[rgba(232,196,122,0.18)] aria-[current=page]:text-gold max-[860px]:shrink-0";

export const sidebarFoot =
  "mt-auto flex flex-col items-start gap-2.5 border-t border-ivory/15 px-2 pt-4 max-[860px]:mt-0 max-[860px]:flex-row max-[860px]:items-center max-[860px]:justify-between";

export const sidebarName = "text-sm font-[650] text-ivory";

export const signout =
  "cursor-pointer rounded-xl border border-ivory/30 bg-transparent px-3 py-2 font-[inherit] text-sm font-[650] text-ivory hover:bg-ivory/8";

export const dashMain =
  "mx-auto w-full max-w-[1040px] px-8 pt-9 pb-16 max-[860px]:px-4 max-[860px]:pt-7 max-[860px]:pb-12";

export const dashTitle =
  "m-0 font-serif text-[clamp(36px,5vw,52px)] font-medium tracking-[-0.03em] text-forest";

export const dashLede = "mt-2 mb-7 text-muted";

export const genderCard =
  "flex items-center gap-9 rounded-[18px] border border-line bg-paper px-7 py-[22px] max-[860px]:flex-col max-[860px]:items-start max-[860px]:gap-[18px]";

export const genderPie = "size-[180px] shrink-0";

export const genderTitle =
  "m-0 font-serif text-[32px] font-medium tracking-[-0.02em] text-forest";

export const genderCount = "mt-1 mb-4 text-[#6d675d]";

export const genderLegend =
  "m-0 flex min-w-60 list-none flex-col gap-2.5 p-0 max-[860px]:w-full max-[860px]:min-w-0";

export const genderItem = "grid grid-cols-[14px_1fr_auto] items-center gap-2.5 text-[#24302b]";

export const genderSwatch = "size-3.5 rounded-full";

export const genderValue = "flex items-baseline gap-2 text-lg text-forest";

export const genderPercent = "text-[13px] font-[650] text-[#6d675d]";

export const actionRow =
  "mt-4 grid grid-cols-3 gap-4 max-[860px]:grid-cols-1";

export const actionBtn =
  "inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-full border-0 bg-forest px-[18px] py-3 font-[inherit] font-semibold text-ivory hover:bg-forest-deep [&_svg]:size-[18px] [&_svg]:shrink-0";

export const rehabBrand =
  "relative flex flex-col justify-end gap-[18px] overflow-hidden bg-[radial-gradient(circle_at_18%_12%,rgba(183,208,236,0.32),transparent_32%),linear-gradient(165deg,#1a3358_0%,#12243f_58%,#0c182c_100%)] px-16 pt-14 pb-[72px] text-ivory after:absolute after:-right-20 after:-bottom-[120px] after:size-80 after:rounded-full after:border after:border-ivory/15 after:content-[''] max-[860px]:gap-3 max-[860px]:px-6 max-[860px]:pt-8 max-[860px]:pb-7 max-[860px]:after:hidden";

export const rehabMark =
  "grid size-16 place-items-center rounded-[18px] bg-[#d7e6f8] font-serif text-[22px] font-semibold tracking-[0.04em] text-navy";

export const rehabMarkSm =
  "grid size-11 place-items-center rounded-[14px] bg-[#d7e6f8] font-serif text-base font-semibold tracking-[0.04em] text-navy";

export const rehabEyebrow = "mt-7 text-[13px] tracking-[0.22em] text-[#d7e6f8] uppercase";

export const rehabKicker = "m-0 text-[11px] tracking-[0.18em] text-[#d7e6f8] uppercase";

export const rehabSidebar =
  "flex flex-col gap-7 bg-[radial-gradient(circle_at_20%_0%,rgba(183,208,236,0.28),transparent_36%),linear-gradient(180deg,#1a3358_0%,#12243f_100%)] px-4 pt-6 pb-5 text-ivory max-[860px]:gap-4 max-[860px]:p-4";

export const rehabNavButton =
  "cursor-pointer rounded-xl border-0 bg-transparent px-3 py-[11px] text-left font-[inherit] text-[15px] font-[650] text-ivory/80 hover:bg-ivory/8 aria-[current=page]:bg-[rgba(215,230,248,0.18)] aria-[current=page]:text-[#d7e6f8] max-[860px]:shrink-0";

export const rehabTitle =
  "m-0 font-serif text-[clamp(36px,5vw,52px)] font-medium tracking-[-0.03em] text-navy";

export const rehabCardTitle =
  "m-0 font-serif text-[34px] font-medium tracking-[-0.03em] text-navy";

export const rehabGenderTitle =
  "m-0 font-serif text-[32px] font-medium tracking-[-0.02em] text-navy";

export const rehabGenderValue = "flex items-baseline gap-2 text-lg text-navy";

export const rehabSubmit =
  "mt-1.5 cursor-pointer rounded-xl border-0 bg-navy px-4 py-3.5 font-[inherit] text-base font-[650] tracking-[0.01em] text-ivory hover:bg-navy-deep disabled:cursor-progress disabled:opacity-70";

export const rehabActionBtn =
  "inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-full border-0 bg-navy px-[18px] py-3 font-[inherit] font-semibold text-ivory hover:bg-navy-deep [&_svg]:size-[18px] [&_svg]:shrink-0";

export const rehabControl =
  "w-full min-w-0 box-border rounded-xl border border-line-strong bg-white px-3.5 py-[13px] text-base font-[450] text-ink outline-offset-1 placeholder:text-[#8b857a] focus:border-navy focus:outline-2 focus:outline-navy read-only:bg-[#f4efe4] read-only:text-[#3e4a44] disabled:bg-[#f4efe4] disabled:text-[#3e4a44]";

export const roster =
  "mt-[22px] overflow-x-auto rounded-[18px] border border-line bg-paper px-2 pt-2 pb-3";

export const table =
  "w-full border-collapse [&_th]:border-t [&_th]:border-[#eee6d8] [&_th]:px-4 [&_th]:py-3.5 [&_th]:text-left [&_th]:text-xs [&_th]:tracking-[0.08em] [&_th]:text-[#6d675d] [&_th]:uppercase [&_td]:border-t [&_td]:border-[#eee6d8] [&_td]:px-4 [&_td]:py-3.5 [&_td]:text-left [&_td]:text-[15px] [&_td]:text-ink";

export const empty = "mx-4 mt-2 mb-[18px] text-muted";

export const rowAction = "w-[1%] text-right whitespace-nowrap";

export const srOnly =
  "absolute -m-px h-px w-px overflow-hidden border-0 p-0 whitespace-nowrap [clip:rect(0,0,0,0)]";

export const burger =
  "inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3 py-2 font-[inherit] text-[13px] font-bold text-forest hover:border-[#c4a35a] hover:bg-[#fbf6ea] aria-expanded:border-[#c4a35a] aria-expanded:bg-[#fbf6ea]";

export const burgerOnly =
  "inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-forest hover:border-[#c4a35a] hover:bg-[#fbf6ea] aria-expanded:border-[#c4a35a] aria-expanded:bg-[#fbf6ea]";

export const rehabBurger =
  "inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3 py-2 font-[inherit] text-[13px] font-bold text-navy hover:border-navy hover:bg-[#eef3fa] disabled:cursor-progress disabled:opacity-60";

export const burgerIcon = "grid w-3.5 gap-[3px]";

export const burgerBar = "block h-0.5 rounded-sm bg-current";

export const dialog =
  "m-auto max-h-[min(820px,calc(100%-32px))] w-[min(880px,calc(100%-32px))] overflow-auto rounded-[22px] border border-line bg-paper p-0 text-ink shadow-[0_24px_50px_rgba(22,36,31,0.16)] backdrop:bg-[rgba(14,36,28,0.46)] [&_h2]:m-0 [&_h2]:font-serif [&_h2]:text-[32px] [&_h2]:font-medium [&_h2]:tracking-[-0.03em] [&_h2]:text-forest [&_h3]:m-0 [&_h3]:mb-3 [&_h3]:font-serif [&_h3]:text-[22px] [&_h3]:font-medium [&_h3]:text-forest [&_section]:px-[22px] [&_section]:pt-2 [&_section]:pb-[18px]";

export const dialogHead = "flex items-start justify-between gap-4 px-[22px] pt-[22px] pb-2";

export const dialogIdentity = "flex min-w-0 items-center gap-4";

export const dialogPhoto =
  "h-[120px] w-24 shrink-0 border-2 border-forest bg-ivory object-cover";

export const dialogKicker =
  "mb-1 text-xs font-bold tracking-[0.14em] text-gold-ink uppercase";

export const dialogActions = "flex flex-wrap justify-end gap-2";

export const dialogClose =
  "cursor-pointer rounded-xl border border-line bg-white px-3 py-2 font-[inherit] text-sm font-bold text-forest hover:border-[#c4a35a] disabled:cursor-wait disabled:opacity-70";

export const dialogSave =
  "cursor-pointer rounded-xl border border-forest bg-forest px-3 py-2 font-[inherit] text-sm font-bold text-ivory disabled:cursor-wait disabled:opacity-70";

export const dialogNote = "mx-[22px] mb-2";

export const detailList =
  "m-0 grid grid-cols-2 gap-x-[18px] gap-y-3 max-[860px]:grid-cols-1 [&_dt]:text-xs [&_dt]:font-bold [&_dt]:tracking-[0.06em] [&_dt]:text-[#6d675d] [&_dt]:uppercase [&_dd]:mt-1 [&_dd]:text-[15px] [&_dd]:leading-normal [&_dd]:whitespace-pre-wrap [&_dd]:text-ink";

export const wide = "col-span-full";

export const fisikCard =
  "rounded-2xl border border-[#eee6d8] bg-white px-3.5 pt-3.5 pb-1";

export const formPage =
  "min-h-svh bg-[radial-gradient(circle_at_100%_0%,rgba(232,196,122,0.22),transparent_26%),#f3efe6] px-7 pt-8 pb-14 text-base text-ink max-[860px]:px-3.5 max-[860px]:pt-5 max-[860px]:pb-9";

export const formWrap =
  "mx-auto flex w-full max-w-[1280px] flex-col gap-[18px] has-[nav]:pb-[46vh]";

export const formTop =
  "flex items-end justify-between gap-4 max-[860px]:flex-col max-[860px]:items-start";

export const kicker = "mb-1 text-sm font-bold tracking-[0.16em] text-gold-ink uppercase";

export const formTitle =
  "m-0 font-serif text-[clamp(42px,4.4vw,56px)] leading-none font-medium tracking-[-0.03em] text-forest";

export const quietBtn =
  "cursor-pointer rounded-full border border-line-strong bg-paper px-4 py-2.5 font-[inherit] text-base font-[650] text-forest hover:bg-[#f6f1e7]";

export const formSubmit =
  "cursor-pointer rounded-full border-0 bg-forest px-[22px] py-3 font-[inherit] text-base font-[650] text-ivory hover:bg-forest-deep disabled:cursor-progress disabled:opacity-65 max-[860px]:w-full";

export const formCard =
  "flex flex-col gap-[26px] rounded-[22px] border border-line bg-paper px-7 pt-7 pb-5 shadow-[0_18px_40px_rgba(22,36,31,0.06)] max-[860px]:rounded-[18px] max-[860px]:px-3.5 max-[860px]:pt-[18px] max-[860px]:pb-4";

export const section =
  "m-0 flex scroll-mt-[156px] items-center gap-2.5 rounded-xl bg-forest px-3.5 py-[11px] text-base font-[650] tracking-[0.01em] text-ivory before:size-2 before:shrink-0 before:rounded-full before:bg-gold before:content-['']";

export const subhead =
  "m-0 scroll-mt-[156px] font-serif text-[30px] font-medium tracking-[-0.02em] text-forest";

export const note = "m-0 text-base leading-normal text-muted";

export function status(kind) {
  return `m-0 min-h-[1.3em] text-base font-[650] ${kind === "error" ? "text-[#8c2f2f]" : "text-[#1c4a3a]"}`;
}

export const formActions =
  "mt-1 flex items-center justify-between gap-3 border-t border-line pt-4 max-[860px]:flex-col max-[860px]:items-stretch";

export const photo =
  "flex h-[120px] w-24 shrink-0 items-center justify-center overflow-hidden rounded-[14px] border border-line-strong bg-[#f6f1e7] object-cover text-muted [&_img]:size-full [&_img]:object-cover";

export const photoEmpty = "h-auto min-h-[120px] overflow-visible px-1 py-2";

export const link =
  "cursor-pointer border-0 bg-transparent p-0 text-[15px] font-[650] text-focus underline underline-offset-2";

export const linkDanger = `${link} text-[#8c2f2f]`;

export const check =
  "flex items-start gap-3 rounded-[14px] border border-line bg-white px-3.5 py-3 text-base font-[650] text-[#24302b] [&_input]:mt-0.5 [&_input]:size-[18px] [&_input]:accent-forest";

export const member =
  "grid gap-3 rounded-2xl border border-line bg-[#fbf8f2] p-4";

export const menu =
  "rounded-[14px] border border-line bg-paper py-1 shadow-[0_16px_32px_rgba(22,36,31,0.1)]";

export const menuButton =
  "w-full cursor-pointer border-0 bg-transparent px-3.5 py-2.5 text-left font-[inherit] text-base text-ink hover:bg-[#f4efe4] data-[active=true]:bg-[#f4efe4]";

export const checkbox = "mt-0.5 size-[18px] accent-forest";

export const laporanPage =
  "min-h-svh bg-[radial-gradient(circle_at_0_0,rgba(232,196,122,0.28),transparent_28%),#f3efe6] px-4 pt-8 pb-16";

export const laporanHead = "mx-auto mb-[22px] flex w-full max-w-[720px] items-center gap-3.5";

export const laporanKicker = "m-0 text-[13px] tracking-[0.22em] text-gold uppercase";

export const laporanTitle = "m-0 font-serif text-[40px] font-medium text-forest";

export const laporanForm =
  "mx-auto flex w-full max-w-[720px] flex-col gap-[18px] [&_fieldset]:m-0 [&_fieldset]:grid [&_fieldset]:gap-3.5 [&_fieldset]:rounded-[18px] [&_fieldset]:border [&_fieldset]:border-line [&_fieldset]:bg-paper [&_fieldset]:p-[22px] [&_legend]:px-2 [&_legend]:font-serif [&_legend]:text-2xl [&_legend]:text-forest [&_input]:w-full [&_input]:box-border [&_input]:rounded-xl [&_input]:border [&_input]:border-line-strong [&_input]:bg-white [&_input]:px-3.5 [&_input]:py-[13px] [&_input]:font-[450] [&_input]:text-ink [&_input]:outline-offset-1 [&_input]:placeholder:text-[#8b857a] [&_input]:focus:border-focus [&_input]:focus:outline-2 [&_input]:focus:outline-focus [&_textarea]:w-full [&_textarea]:box-border [&_textarea]:resize-y [&_textarea]:rounded-xl [&_textarea]:border [&_textarea]:border-line-strong [&_textarea]:bg-white [&_textarea]:px-3.5 [&_textarea]:py-[13px] [&_textarea]:font-[450] [&_textarea]:text-ink [&_textarea]:outline-offset-1 [&_textarea]:focus:border-focus [&_textarea]:focus:outline-2 [&_textarea]:focus:outline-focus";

export const stepper =
  "sticky top-3 z-[6] rounded-[18px] border border-line bg-paper px-3 pt-[18px] pb-3.5 shadow-[0_10px_28px_rgba(22,36,31,0.06)] max-[860px]:top-2 max-[860px]:px-2 max-[860px]:pt-3.5 max-[860px]:pb-2.5";

export const stepperList =
  "relative m-0 flex list-none p-0 before:absolute before:top-[22px] before:right-[8%] before:left-[8%] before:h-0.5 before:bg-line before:content-[''] max-[860px]:before:top-[18px]";

export const stepperItem = "group relative z-[1] min-w-0 flex-1";

export const stepperButton =
  "flex w-full cursor-pointer flex-col items-center gap-2 border-0 bg-transparent p-0 font-[inherit] text-[#8b857a] group-data-[active=true]:text-forest";

export const stepperIcon =
  "grid size-[46px] place-items-center rounded-full border-2 border-line-strong bg-[#f6f1e7] text-[#6d7872] group-data-[active=true]:border-forest group-data-[active=true]:bg-forest group-data-[active=true]:text-gold group-data-[active=true]:shadow-[0_0_0_4px_rgba(22,56,44,0.14)] max-[860px]:size-[38px] [&_svg]:size-5";

export const stepperLabel =
  "flex max-w-full flex-col items-center gap-px text-center text-base leading-[1.2] font-[650] max-[860px]:text-[13px] [&_span]:text-[13px] [&_span]:tracking-[0.08em]";

export const dropdown = "relative w-full";

export const dropdownTrigger =
  "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-line-strong bg-white px-3.5 py-[13px] text-left font-[inherit] text-base font-[450] text-ink outline-offset-1 focus:border-focus focus:outline-2 focus:outline-focus data-[empty=true]:text-[#8b857a] [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-[#6d7872]";

export const dropdownMenu =
  "absolute right-0 left-0 z-40 m-0 max-h-60 list-none overflow-auto rounded-[14px] border border-line bg-paper p-1.5 shadow-[0_16px_32px_rgba(22,36,31,0.12)]";

export const dropdownOption =
  "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] border-0 bg-transparent px-2.5 py-[9px] text-left font-[inherit] text-base text-ink data-[active=true]:bg-[#f4efe4] data-[selected=true]:font-[650] data-[selected=true]:text-forest [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-forest";

export const dropdownRequired =
  "pointer-events-none absolute m-0 size-px border-0 p-0 opacity-0";
