import journal from './meta/_journal.json';
import m0000 from './0000_init.sql';
import m0001 from './0001_warmup_and_prep_sets.sql';
import m0002 from './0002_session_targets.sql';
import m0003 from './0003_stable_exercise_ids.sql';

  export default {
    journal,
    migrations: {
      m0000,
m0001,
m0002,
m0003
    }
  }
  