// UI strings in English and Persian. Exercise content lives in the library data, not here.
import type { Equipment, Lang, Level, Muscle } from './types';

const en = {
  app_name: 'Tamrin',
  tagline: 'Home workouts, offline',
  // nav
  nav_home: 'Home', nav_library: 'Exercises', nav_programs: 'Programs', nav_history: 'Progress', nav_settings: 'Settings',
  // common
  save: 'Save', cancel: 'Cancel', delete: 'Delete', edit: 'Edit', duplicate: 'Duplicate', close: 'Close', back: 'Back', done: 'Done',
  add: 'Add', start: 'Start', next: 'Next', skip: 'Skip', search: 'Search', all: 'All', none: 'None', yes: 'Yes', no: 'No', ok: 'OK',
  confirm_delete: 'Delete this permanently?', saved: 'Saved', deleted: 'Deleted', copied: 'Copied', error: 'Something went wrong',
  reps: 'reps', rep: 'rep', sec: 'sec', min: 'min', sets: 'sets', set: 'Set', rest: 'Rest', time: 'Time', per_side: 'each side',
  minutes_short: 'min', seconds_short: 's', of: 'of', more: 'More', less: 'Less', clear: 'Clear', filters: 'Filters', results: 'results',
  // levels / equipment / kinds
  level: 'Level', level_beginner: 'Beginner', level_intermediate: 'Intermediate', level_expert: 'Advanced',
  equipment: 'Equipment', eq_none: 'No equipment', eq_dumbbell: 'Dumbbells', eq_kettlebell: 'Kettlebell', eq_band: 'Resistance band',
  eq_pullupBar: 'Pull-up bar', eq_bench: 'Bench / chair', eq_gym: 'Gym (machine, cable, barbell)', prop_mat: 'Mat (recommended)', prop_strap: 'Towel, belt or stick',
  kind_all: 'All', kind_strength: 'Strength', kind_stretch: 'Stretching', kind_cardio: 'Cardio & jumps',
  muscles: 'Muscles', primary_muscles: 'Main muscles', secondary_muscles: 'Also works',
  // home
  greeting_morning: 'Good morning', greeting_day: 'Hello', greeting_evening: 'Good evening',
  today_plan: "Today's workout", no_plan_today: 'Nothing planned for today', rest_day_hint: 'A rest day is part of training too. Or pick any workout below.',
  start_workout: 'Start workout', quick_start: 'Quick start', streak: 'Streak', days: 'days', day: 'day', this_week: 'This week',
  weekly_goal: 'Weekly goal', workouts: 'workouts', workout: 'workout', total_time: 'Total time',
  empty_home_title: 'Build your first program', empty_home_text: 'Pick exercises from the library, set your sets, reps and rest, and choose your days.',
  create_program: 'Create a program', browse_library: 'Browse exercises', suggested_for_you: 'Suggested for you',
  suggested_hint: 'Based on your level and equipment', recent_workouts: 'Recent workouts', see_all: 'See all',
  // library
  library_title: 'Exercise library', library_sub: '{n} exercises with animation and instructions', search_ph: 'Search in English or Persian…',
  for_me_only: 'Only what I can do', no_results: 'No exercise matches these filters.', muscle_map: 'Muscle map',
  tap_muscle: 'Tap a muscle to filter', front: 'Front', back_side: 'Back',
  // exercise page
  how_to: 'How to do it', good_for: 'What it is good for', mistakes: 'Common mistakes', tips: 'Tips', variations: 'Variations',
  easier: 'Easier', harder: 'Harder', similar: 'Similar', add_to_program: 'Add to a program', try_now: 'Try now', props: 'Helpful at home',
  timed_ex: 'Done for time', reps_ex: 'Done for reps', source_credit: 'Images and English instructions: free-exercise-db (public domain).',
  source_credit_anim: 'English instructions: free-exercise-db (public domain).',
  pick_program: 'Add to which program?', new_program: 'New program', added_to: 'Added to {name}',
  // programs
  programs_title: 'Programs', my_programs: 'My programs', hark_programs: 'Ready-made programs',
  hark_programs_hint: 'Ready-made programs that arrive with app updates. Open one to see its details and source; tap “Add to my programs” to use and edit your own copy.',
  my_programs_hint: 'Programs you built or added. Edit them freely – they are yours.', my_empty_hint: 'Build your own program, or add one from Ready-made programs.',
  browse_ready: 'See ready-made programs', from_ready: 'Ready-made', already_mine: 'This program is already in My programs. You can add another copy.', add_another_copy: 'Add another copy',
  hark_empty: 'No programs yet. New ones arrive with app updates – keep the app updated.',
  my_empty: 'You have no programs yet.', program_name: 'Program name', program_desc: 'Description (optional)',
  program_name_ph: 'e.g. Full body at home', exercises: 'Exercises', exercise: 'exercise', add_exercises: 'Add exercises',
  warmup: 'Warm-up', cooldown: 'Cool-down', auto_warmup: 'Automatic warm-up', auto_cooldown: 'Automatic cool-down',
  warmup_hint: 'About 3 minutes of joint mobility and light cardio before you start.',
  cooldown_hint: 'About 3 minutes of stretches for the muscles you worked.',
  training_days: 'Training days', any_day: 'Any day', workout_days: 'Days', add_workout: 'Add another day (A/B…)', workout_name: 'Workout name',
  workout_default_name: 'Workout {n}', remove_workout: 'Remove this workout', mode_reps: 'Reps', mode_time: 'Time',
  rest_between: 'Rest between sets', rest_after: 'Rest after exercise', move_up: 'Move up', move_down: 'Move down', remove: 'Remove',
  est_duration: '≈ {n} min', items_count: '{n} exercises', add_to_mine: 'Add to my programs', added_mine: 'Added to My programs – you can edit it now.',
  loc_home: 'Home', loc_gym: 'Gym', loc_home_gym: 'Home + Gym', loc_at_home: 'At home', loc_at_gym: 'At the gym · needs a gym',
  range_reps: '{a}–{b} reps', range_seconds: '{a}–{b} s',
  source: 'Source', style: 'Style', suggested_value: 'suggested', suggested_legend: 'Values marked “suggested” were not stated in the source; Hark suggested them.',
  open_source: 'Open source link', retrieved: 'Collected', custom_exercise: 'Custom exercise', new_custom: 'New custom exercise',
  custom_hint: 'For a move that is not in the library: give it a name, steps and up to two photos (start and end position).',
  custom_name: 'Exercise name', custom_steps: 'Steps (one per line)', custom_photos: 'Photos (start / end)', add_photo: 'Add photo',
  my_exercises: 'My exercises', select_exercises: 'Select exercises', selected_n: '{n} selected', add_selected: 'Add {n}',
  unsaved: 'Discard unsaved changes?', need_name: 'Give the program a name', need_items: 'Add at least one exercise',
  // player
  get_ready: 'Get ready', up_next: 'Up next', rest_time: 'Rest', pause: 'Pause', resume: 'Resume', end_workout: 'End workout',
  end_confirm: 'End the workout now? Completed sets are saved.', done_set: 'Set done', target: 'Target', reps_done: 'Reps done',
  swap: 'Swap', swap_title: 'Swap for an easier or harder version', no_variations: 'No variations for this exercise.',
  add_15: '+15 s', workout_complete: 'Workout complete!', great_job: 'Great job', session_summary: 'Summary', duration: 'Duration',
  sets_done: 'Sets done', back_home: 'Back home', side_left: 'Left side', side_right: 'Right side', switch_sides: 'Switch sides',
  start_timer: 'Start timer', phase_warmup: 'Warm-up', phase_main: 'Workout', phase_cooldown: 'Cool-down', last_set: 'Last set',
  voice_go: 'Go', voice_rest: 'Rest', voice_next: 'Next', voice_done: 'Workout complete. Great job!', voice_halfway: 'Halfway',
  voice_last: 'Last set', show_steps: 'How to', hide_steps: 'Hide',
  // history
  history_title: 'Your progress', calendar: 'Calendar', no_sessions: 'No workouts yet. Your finished workouts appear here.',
  per_week: 'Workouts per week', minutes_per_week: 'Minutes per week', exercise_progress: 'Exercise progress',
  pick_exercise: 'Choose an exercise', best: 'Best', total_reps: 'Total reps', longest_streak: 'Longest streak',
  total_workouts: 'Workouts', delete_session: 'Delete this workout from history?', partial: 'Ended early', sessions: 'Workout log',
  // settings
  settings_title: 'Settings', language: 'Language', theme: 'Theme', theme_system: 'System', theme_light: 'Light', theme_dark: 'Dark',
  profile: 'Profile', your_name: 'Your name', your_level: 'Your level', your_equipment: 'Equipment you have',
  your_equipment_hint: 'Used for “Only what I can do” and suggestions. Bodyweight moves are always included.',
  workout_settings: 'Workout player', sound: 'Sound beeps', vibration: 'Vibration', voice: 'Voice cues', voice_hint: 'Persian uses the voice built into the app (works offline). English uses your phone’s text-to-speech voice.',
  keep_awake: 'Keep screen on during workouts', default_rest: 'Default rest', get_ready_time: 'Get-ready countdown',
  weekly_goal_label: 'Weekly goal (workouts)', reminders: 'Workout reminders', reminders_hint: 'A notification on your chosen days and time.',
  add_reminder: 'Add reminder', reminders_web: 'Reminders work in the Android app. In the browser they are not available.',
  notif_denied: 'Notifications are blocked. Allow them for Tamrin in Android settings.', reminder_title: 'Time to train 💪', reminder_body: 'Your workout is waiting. A few minutes is enough!',
  data: 'Your data', backup: 'Backup', export_backup: 'Save a backup file', import_backup: 'Restore from file', backup_hint: 'Everything stays on this device. Save a backup file now and then (programs, history, custom exercises, settings).',
  import_confirm: 'Restore this backup? It replaces your current programs, history and settings.', imported: 'Backup restored',
  bad_backup: 'This file is not a Tamrin backup.', reset_all: 'Delete all data', reset_confirm: 'Delete all programs, history and settings on this device?',
  offline_images: 'Save all exercise images for offline use', offline_images_hint: 'About 19 MB, including the animations (and 4 MB more for the Persian voice guide when the app is in Persian). The Android app already has them built in.',
  offline_done: 'All images saved for offline use', downloading: 'Downloading…',
  about: 'About', version: 'Version', check_updates: 'Check for updates', checking: 'Checking…', up_to_date: 'You have the latest version.',
  update_available: 'Version {v} is available', update_download: 'Download the new APK', update_hint_android: 'The download opens in your browser. Open the file and tap “Update”: it installs over this version and keeps all your data.',
  update_hint_web: 'The web version updates itself; reload the page when asked.', update_failed: 'Could not check (no internet or GitHub is not reachable).',
  auto_check: 'Check for updates once a day', about_text: 'Free and open source (MIT). No account, no ads, no tracking. Works fully offline; your data never leaves your device.',
  source_code: 'Source code on GitHub', credits: 'Other exercise images and English instructions from free-exercise-db (public domain). Persian translations, tips and programs by Hark.',
  oed_animations: 'Exercise animations:', oed_by: 'by Laurent Wu, licensed under',
  oed_changes: 'Changes: resized, widened to a 3:2 frame, re-encoded as WebP, and two still frames taken from each animation.',
  voice_credit_a: 'Persian voice guide: made offline with', voice_credit_b: 'and its “amir” Persian voice', voice_credit_d: 'trained on the Datacula Persian speech dataset,',
  voice_credit_c: 'Piper is only used to make the clips and is not part of the app.',
  web_version: 'Web version', install_app: 'Install the app', reload: 'Reload', new_version_ready: 'A new version is ready',
  // onboarding
  welcome_title: 'Welcome to Tamrin', welcome_text: 'Your home gym in your pocket. Let’s set it up in 20 seconds.',
  choose_language: 'Choose language', get_started: 'Get started', continue: 'Continue',
  // weekdays (index 0 = Saturday)
  wd_short: ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  wd_long: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
};

export type Strings = typeof en;

const fa: Strings = {
  app_name: 'تمرین',
  tagline: 'ورزش در خانه، آفلاین',
  nav_home: 'خانه', nav_library: 'حرکات', nav_programs: 'برنامه‌ها', nav_history: 'پیشرفت', nav_settings: 'تنظیمات',
  save: 'ذخیره', cancel: 'انصراف', delete: 'حذف', edit: 'ویرایش', duplicate: 'کپی', close: 'بستن', back: 'بازگشت', done: 'تمام',
  add: 'افزودن', start: 'شروع', next: 'بعدی', skip: 'رد کردن', search: 'جستجو', all: 'همه', none: 'هیچ', yes: 'بله', no: 'خیر', ok: 'باشه',
  confirm_delete: 'برای همیشه حذف شود؟', saved: 'ذخیره شد', deleted: 'حذف شد', copied: 'کپی شد', error: 'مشکلی پیش آمد',
  reps: 'تکرار', rep: 'تکرار', sec: 'ثانیه', min: 'دقیقه', sets: 'ست', set: 'ست', rest: 'استراحت', time: 'زمان', per_side: 'هر طرف',
  minutes_short: 'دقیقه', seconds_short: 'ث', of: 'از', more: 'بیشتر', less: 'کمتر', clear: 'پاک کردن', filters: 'فیلترها', results: 'نتیجه',
  level: 'سطح', level_beginner: 'مبتدی', level_intermediate: 'متوسط', level_expert: 'پیشرفته',
  equipment: 'وسایل', eq_none: 'بدون وسیله', eq_dumbbell: 'دمبل', eq_kettlebell: 'کتل‌بل', eq_band: 'کش مقاومتی',
  eq_pullupBar: 'میله‌ی بارفیکس', eq_bench: 'نیمکت / صندلی', eq_gym: 'باشگاه (دستگاه، سیم‌کش، هالتر)', prop_mat: 'زیرانداز (پیشنهادی)', prop_strap: 'حوله، کمربند یا چوب',
  kind_all: 'همه', kind_strength: 'قدرتی', kind_stretch: 'کششی', kind_cardio: 'هوازی و پرشی',
  muscles: 'عضلات', primary_muscles: 'عضلات اصلی', secondary_muscles: 'عضلات کمکی',
  greeting_morning: 'صبح بخیر', greeting_day: 'سلام', greeting_evening: 'عصر بخیر',
  today_plan: 'تمرین امروز', no_plan_today: 'امروز برنامه‌ای ندارید', rest_day_hint: 'روز استراحت هم بخشی از تمرین است. یا هر تمرینی را از پایین انتخاب کنید.',
  start_workout: 'شروع تمرین', quick_start: 'شروع سریع', streak: 'روزهای پیاپی', days: 'روز', day: 'روز', this_week: 'این هفته',
  weekly_goal: 'هدف هفتگی', workouts: 'تمرین', workout: 'تمرین', total_time: 'زمان کل',
  empty_home_title: 'اولین برنامه‌ات را بساز', empty_home_text: 'حرکت‌ها را از کتابخانه انتخاب کن، ست و تکرار و استراحت را تعیین کن و روزهای تمرین را بچین.',
  create_program: 'ساختن برنامه', browse_library: 'دیدن حرکات', suggested_for_you: 'پیشنهاد برای تو',
  suggested_hint: 'بر اساس سطح و وسایل تو', recent_workouts: 'تمرین‌های اخیر', see_all: 'همه',
  library_title: 'کتابخانه‌ی حرکات', library_sub: '{n} حرکت با انیمیشن و آموزش', search_ph: 'جستجو به فارسی یا انگلیسی…',
  for_me_only: 'فقط حرکاتی که می‌توانم', no_results: 'هیچ حرکتی با این فیلترها پیدا نشد.', muscle_map: 'نقشه‌ی عضلات',
  tap_muscle: 'روی عضله بزنید تا فیلتر شود', front: 'جلو', back_side: 'پشت',
  how_to: 'روش انجام', good_for: 'به چه دردی می‌خورد', mistakes: 'اشتباهات رایج', tips: 'نکته‌ها', variations: 'حرکات جایگزین',
  easier: 'آسان‌تر', harder: 'سخت‌تر', similar: 'مشابه', add_to_program: 'افزودن به برنامه', try_now: 'امتحان کن', props: 'در خانه کمک می‌کند',
  timed_ex: 'زمانی', reps_ex: 'تکراری', source_credit: 'تصاویر و متن انگلیسی: free-exercise-db (مالکیت عمومی).',
  source_credit_anim: 'متن انگلیسی: free-exercise-db (مالکیت عمومی).',
  pick_program: 'به کدام برنامه اضافه شود؟', new_program: 'برنامه‌ی جدید', added_to: 'به «{name}» اضافه شد',
  programs_title: 'برنامه‌ها', my_programs: 'برنامه‌های من', hark_programs: 'برنامه‌های آماده',
  hark_programs_hint: 'برنامه‌های آماده با به‌روزرسانی‌ها می‌رسند. هر کدام را باز کنید تا جزئیات و منبعش را ببینید و با «افزودن به برنامه‌های من» یک نسخه‌ی قابل ویرایش بگیرید.',
  my_programs_hint: 'برنامه‌هایی که خودتان ساخته‌اید یا اضافه کرده‌اید؛ هر طور خواستید ویرایششان کنید.', my_empty_hint: 'برنامه‌ی خودتان را بسازید یا یکی از برنامه‌های آماده را اضافه کنید.',
  browse_ready: 'دیدن برنامه‌های آماده', from_ready: 'آماده', already_mine: 'این برنامه قبلاً به برنامه‌های شما اضافه شده است؛ می‌توانید یک نسخه‌ی دیگر هم اضافه کنید.', add_another_copy: 'افزودن یک نسخه‌ی دیگر',
  hark_empty: 'هنوز برنامه‌ای نیست. برنامه‌های جدید با به‌روزرسانی می‌رسند؛ برنامه را به‌روز نگه دارید.',
  my_empty: 'هنوز برنامه‌ای نساخته‌اید.', program_name: 'نام برنامه', program_desc: 'توضیح (اختیاری)',
  program_name_ph: 'مثلاً: تمام‌بدن در خانه', exercises: 'حرکات', exercise: 'حرکت', add_exercises: 'افزودن حرکت',
  warmup: 'گرم کردن', cooldown: 'سرد کردن', auto_warmup: 'گرم کردن خودکار', auto_cooldown: 'سرد کردن خودکار',
  warmup_hint: 'حدود ۳ دقیقه حرکات مفصلی و هوازی سبک قبل از شروع.',
  cooldown_hint: 'حدود ۳ دقیقه کشش برای عضلاتی که کار کردید.',
  training_days: 'روزهای تمرین', any_day: 'هر روز', workout_days: 'روزها', add_workout: 'افزودن روز دیگر (A/B…)', workout_name: 'نام تمرین',
  workout_default_name: 'تمرین {n}', remove_workout: 'حذف این تمرین', mode_reps: 'تکرار', mode_time: 'زمان',
  rest_between: 'استراحت بین ست‌ها', rest_after: 'استراحت بعد از حرکت', move_up: 'بالا', move_down: 'پایین', remove: 'حذف',
  est_duration: '≈ {n} دقیقه', items_count: '{n} حرکت', add_to_mine: 'افزودن به برنامه‌های من', added_mine: 'به برنامه‌های من اضافه شد؛ حالا می‌توانید ویرایشش کنید.',
  loc_home: 'خانه', loc_gym: 'باشگاه', loc_home_gym: 'خانه + باشگاه', loc_at_home: 'در خانه', loc_at_gym: 'در باشگاه · به باشگاه نیاز دارد',
  range_reps: '{a} تا {b} تکرار', range_seconds: '{a} تا {b} ثانیه',
  source: 'منبع', style: 'سبک', suggested_value: 'پیشنهادی', suggested_legend: 'مقدارهای «پیشنهادی» در منبع گفته نشده بود و هارک پیشنهاد داده است.',
  open_source: 'باز کردن لینک منبع', retrieved: 'تاریخ جمع‌آوری', custom_exercise: 'حرکت دلخواه', new_custom: 'حرکت دلخواه جدید',
  custom_hint: 'برای حرکتی که در کتابخانه نیست: نام، مراحل و حداکثر دو عکس (حالت شروع و پایان) بدهید.',
  custom_name: 'نام حرکت', custom_steps: 'مراحل (هر خط یک مرحله)', custom_photos: 'عکس‌ها (شروع / پایان)', add_photo: 'افزودن عکس',
  my_exercises: 'حرکات من', select_exercises: 'انتخاب حرکات', selected_n: '{n} انتخاب شده', add_selected: 'افزودن {n}',
  unsaved: 'تغییرات ذخیره‌نشده دور ریخته شود؟', need_name: 'برای برنامه یک نام بنویسید', need_items: 'حداقل یک حرکت اضافه کنید',
  get_ready: 'آماده شو', up_next: 'حرکت بعدی', rest_time: 'استراحت', pause: 'توقف', resume: 'ادامه', end_workout: 'پایان تمرین',
  end_confirm: 'تمرین الان تمام شود؟ ست‌های انجام‌شده ذخیره می‌شوند.', done_set: 'ست تمام شد', target: 'هدف', reps_done: 'تکرار انجام‌شده',
  swap: 'تعویض', swap_title: 'تعویض با نسخه‌ی آسان‌تر یا سخت‌تر', no_variations: 'برای این حرکت جایگزینی نیست.',
  add_15: '۱۵+ ثانیه', workout_complete: 'تمرین تمام شد!', great_job: 'عالی بود', session_summary: 'خلاصه', duration: 'مدت',
  sets_done: 'ست انجام‌شده', back_home: 'بازگشت به خانه', side_left: 'سمت چپ', side_right: 'سمت راست', switch_sides: 'طرف را عوض کن',
  start_timer: 'شروع زمان', phase_warmup: 'گرم کردن', phase_main: 'تمرین', phase_cooldown: 'سرد کردن', last_set: 'ست آخر',
  voice_go: 'شروع', voice_rest: 'استراحت', voice_next: 'حرکت بعدی', voice_done: 'تمرین تمام شد. عالی بود!', voice_halfway: 'نصف راه',
  voice_last: 'ست آخر', show_steps: 'روش انجام', hide_steps: 'بستن',
  history_title: 'پیشرفت تو', calendar: 'تقویم', no_sessions: 'هنوز تمرینی ثبت نشده. تمرین‌های تمام‌شده این‌جا می‌آیند.',
  per_week: 'تمرین در هفته', minutes_per_week: 'دقیقه در هفته', exercise_progress: 'پیشرفت در حرکت',
  pick_exercise: 'یک حرکت انتخاب کنید', best: 'بهترین', total_reps: 'مجموع تکرار', longest_streak: 'بیشترین روزهای پیاپی',
  total_workouts: 'تمرین‌ها', delete_session: 'این تمرین از تاریخچه حذف شود؟', partial: 'نیمه‌کاره', sessions: 'تاریخچه‌ی تمرین',
  settings_title: 'تنظیمات', language: 'زبان', theme: 'پوسته', theme_system: 'هماهنگ با گوشی', theme_light: 'روشن', theme_dark: 'تیره',
  profile: 'پروفایل', your_name: 'نام شما', your_level: 'سطح شما', your_equipment: 'وسایلی که دارید',
  your_equipment_hint: 'برای «فقط حرکاتی که می‌توانم» و پیشنهادها استفاده می‌شود. حرکات با وزن بدن همیشه هستند.',
  workout_settings: 'پخش تمرین', sound: 'صدای بوق', vibration: 'لرزش', voice: 'راهنمای صوتی', voice_hint: 'فارسی با صدای خود برنامه، بدون نیاز به اینترنت. انگلیسی با صدای «تبدیل متن به گفتار» گوشی.',
  keep_awake: 'روشن ماندن صفحه هنگام تمرین', default_rest: 'استراحت پیش‌فرض', get_ready_time: 'شمارش آماده شدن',
  weekly_goal_label: 'هدف هفتگی (تعداد تمرین)', reminders: 'یادآور تمرین', reminders_hint: 'یک اعلان در روزها و ساعت دلخواه.',
  add_reminder: 'افزودن یادآور', reminders_web: 'یادآورها در نسخه‌ی اندروید کار می‌کنند و در مرورگر در دسترس نیستند.',
  notif_denied: 'اعلان‌ها مسدود است. در تنظیمات اندروید اجازه‌ی اعلان را برای «تمرین» روشن کنید.', reminder_title: 'وقت تمرینه 💪', reminder_body: 'تمرینت منتظرته. چند دقیقه هم کافیه!',
  data: 'داده‌های شما', backup: 'پشتیبان', export_backup: 'ذخیره‌ی فایل پشتیبان', import_backup: 'بازگردانی از فایل', backup_hint: 'همه‌چیز فقط روی همین دستگاه است. هر از گاهی فایل پشتیبان بگیرید (برنامه‌ها، تاریخچه، حرکات دلخواه و تنظیمات).',
  import_confirm: 'این پشتیبان بازگردانی شود؟ برنامه‌ها، تاریخچه و تنظیمات فعلی جایگزین می‌شوند.', imported: 'پشتیبان بازگردانی شد',
  bad_backup: 'این فایل پشتیبان «تمرین» نیست.', reset_all: 'حذف همه‌ی داده‌ها', reset_confirm: 'همه‌ی برنامه‌ها، تاریخچه و تنظیمات این دستگاه حذف شود؟',
  offline_images: 'ذخیره‌ی همه‌ی تصاویر برای استفاده‌ی آفلاین', offline_images_hint: 'حدود ۲۳ مگابایت، همراه انیمیشن‌ها و راهنمای صوتی فارسی. نسخه‌ی اندروید همه را از قبل دارد.',
  offline_done: 'همه‌ی تصاویر برای حالت آفلاین ذخیره شد', downloading: 'در حال دانلود…',
  about: 'درباره', version: 'نسخه', check_updates: 'بررسی به‌روزرسانی', checking: 'در حال بررسی…', up_to_date: 'آخرین نسخه را دارید.',
  update_available: 'نسخه‌ی {v} آماده است', update_download: 'دانلود APK جدید', update_hint_android: 'دانلود در مرورگر باز می‌شود. فایل را باز کنید و «به‌روزرسانی» را بزنید؛ روی همین نسخه نصب می‌شود و همه‌ی داده‌ها می‌مانند.',
  update_hint_web: 'نسخه‌ی وب خودش به‌روز می‌شود؛ وقتی پیام آمد صفحه را دوباره بارگذاری کنید.', update_failed: 'بررسی نشد (اینترنت نیست یا گیت‌هاب در دسترس نیست).',
  auto_check: 'روزی یک بار به‌روزرسانی را بررسی کن', about_text: 'رایگان و متن‌باز (MIT). بدون حساب کاربری، بدون تبلیغ، بدون ردیابی. کاملاً آفلاین کار می‌کند و داده‌هایتان از دستگاه خارج نمی‌شود.',
  source_code: 'کد منبع در گیت‌هاب', credits: 'بقیه‌ی تصاویر حرکات و متن انگلیسی از free-exercise-db (مالکیت عمومی). ترجمه‌ی فارسی، نکته‌ها و برنامه‌ها از هارک.',
  oed_animations: 'انیمیشن حرکات:', oed_by: 'اثر Laurent Wu، با مجوز',
  oed_changes: 'تغییرات: کوچک‌شده، به قاب ۳:۲ گسترش‌یافته، دوباره به WebP فشرده‌شده و دو تصویر ثابت از هر انیمیشن برداشته شده است.',
  voice_credit_a: 'راهنمای صوتی فارسی: ساخته‌شده به‌صورت آفلاین با', voice_credit_b: 'و صدای فارسی «امیر» آن', voice_credit_d: 'که با داده‌های گفتار فارسی Datacula آموزش دیده است،',
  voice_credit_c: 'Piper فقط برای ساختن صداها به کار رفته و جزو برنامه نیست.',
  web_version: 'نسخه‌ی وب', install_app: 'نصب برنامه', reload: 'بارگذاری دوباره', new_version_ready: 'نسخه‌ی جدید آماده است',
  welcome_title: 'به «تمرین» خوش آمدی', welcome_text: 'باشگاه خانگی تو در جیبت. در ۲۰ ثانیه آماده‌اش کنیم.',
  choose_language: 'انتخاب زبان', get_started: 'شروع کنیم', continue: 'ادامه',
  wd_short: ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'],
  wd_long: ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'],
  months: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']
};

export const STRINGS: Record<Lang, Strings> = { en, fa };

type StringKey = { [K in keyof Strings]: Strings[K] extends string ? K : never }[keyof Strings];

export function translate(lang: Lang, key: StringKey, vars?: Record<string, string | number>): string {
  let s = STRINGS[lang][key] as string;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, typeof v === 'number' ? num(v, lang) : v);
  return s;
}
export type T = (key: StringKey, vars?: Record<string, string | number>) => string;

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export function digits(s: string | number, lang: Lang): string {
  const str = String(s);
  return lang === 'fa' ? str.replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]) : str;
}
export function num(n: number, lang: Lang): string {
  return digits(Math.round(n * 10) / 10, lang);
}

/** 75 → "1:15" */
export function clock(totalSec: number, lang: Lang): string {
  const s = Math.max(0, Math.round(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return digits(`${m}:${String(r).padStart(2, '0')}`, lang);
}

export function durationText(sec: number, lang: Lang): string {
  const m = Math.round(sec / 60);
  if (m < 1) return `${digits(Math.round(sec), lang)} ${lang === 'fa' ? 'ثانیه' : 'sec'}`;
  if (m < 60) return `${digits(m, lang)} ${lang === 'fa' ? 'دقیقه' : 'min'}`;
  const h = Math.floor(m / 60);
  return lang === 'fa' ? `${digits(h, lang)} ساعت و ${digits(m % 60, lang)} دقیقه` : `${h} h ${m % 60} min`;
}

export const MUSCLE_NAMES: Record<Muscle, { en: string; fa: string }> = {
  abdominals: { en: 'Abs', fa: 'شکم' },
  abductors: { en: 'Outer thighs', fa: 'بیرون ران' },
  adductors: { en: 'Inner thighs', fa: 'داخل ران' },
  biceps: { en: 'Biceps', fa: 'جلوبازو' },
  calves: { en: 'Calves', fa: 'ساق پا' },
  chest: { en: 'Chest', fa: 'سینه' },
  forearms: { en: 'Forearms', fa: 'ساعد' },
  glutes: { en: 'Glutes', fa: 'باسن' },
  hamstrings: { en: 'Hamstrings', fa: 'پشت ران' },
  lats: { en: 'Lats', fa: 'زیربغل' },
  'lower back': { en: 'Lower back', fa: 'پایین کمر' },
  'middle back': { en: 'Middle back', fa: 'میانه‌ی پشت' },
  neck: { en: 'Neck', fa: 'گردن' },
  quadriceps: { en: 'Quads', fa: 'جلوی ران' },
  shoulders: { en: 'Shoulders', fa: 'سرشانه' },
  traps: { en: 'Traps', fa: 'ذوزنقه (کول)' },
  triceps: { en: 'Triceps', fa: 'پشت‌بازو' }
};

export function muscleName(m: Muscle, lang: Lang): string {
  return MUSCLE_NAMES[m]?.[lang] ?? m;
}
export function levelName(l: Level, t: T): string {
  return t(l === 'beginner' ? 'level_beginner' : l === 'intermediate' ? 'level_intermediate' : 'level_expert');
}
export function equipmentName(e: Equipment | 'none', t: T): string {
  return t(`eq_${e}` as StringKey);
}
