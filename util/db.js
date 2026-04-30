import mongoose from 'mongoose';
import events from '../util/event.js';

class Database {
    constructor(url) {
        mongoose.connect(url);
        this.db = mongoose.connection;
        this.db.on('error', console.error.bind(console, 'connection error:'));
        this.db.once('open', () => {
            console.log('Successfully connected to database.');
            events.emit('db-connected');
        }); 
    }
}

export default Database;