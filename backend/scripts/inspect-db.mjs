import Database from 'better-sqlite3';

const db = new Database('./data/frame.db');
console.log('users', db.prepare('select id,email,credits from users').all());
console.log('frames', db.prepare('select device_id,name,owner_user_id,friend_code,last_seen_at from frames').all());
console.log('members', db.prepare('select * from frame_members').all());
console.log('media', db.prepare('select id,frame_device_id,mime,kind,created_at from media').all());
