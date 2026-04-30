import fs from 'fs';
import events from './util/event.js';
import dotenv from 'dotenv';
dotenv.config({
    path: `./config/.env.${process.env.NODE_ENV}`
});

import Bot from './bot.js';
const bot = new Bot();

//Handlers & Commands
import diceRoller from './modules/diceRoller.js';
import { 
    onReject,
    ejectOnFail,
    ignoreBots,
    ignoreDMs,
    restrictToRoles, 
    restrictToChannels, 
    excludeChannels, 
    excludeRoles,
    filterContent,
} from './modules/filters.js';

import GlobalCommands from './modules/GlobalCommands.js';
import AdminCommands from './modules/AdminCommands.js';
import UserModule from './modules/UserModule/UserModule.js';
import PostCommand from './modules/commands/post.js';
import { requireEcon } from './modules/UserModule/UserFilters.js';

const userModule = new UserModule(bot);
//TODO: Separate event for bot-connect AND db-ready
events.on('bot-connected', () => userModule.init());

const postCommand = new PostCommand({ channelId: process.env.BULLETIN_CHANNEL_ID });
const globalCommandHandler = new GlobalCommands().getHandler();
const adminCommandHandler = new AdminCommands().getHandler();
const userCommandHandler = userModule.getHandler();
const postCommandHandler = postCommand.getHandler();


//Global language filter
let badWordsString = fs.readFileSync('config/bad-words.txt', 'utf8');
let badWordsArray = badWordsString.split('\n');
bot.addMessageHandler([
    ejectOnFail([
        filterContent(badWordsArray),
    ]),
], (message) => { //Eject handler
    message.delete();
});

//Bot and DM filter
bot.addMessageHandler([
    ejectOnFail([
        ignoreBots,
        ignoreDMs,
    ]),
]);

//Basic commands
bot.addMessageHandler([
    diceRoller(),
    globalCommandHandler,
    userCommandHandler,
]);

//Post command
//TODO: Create easier syntax for including paid commands
bot.addMessageHandler([
    postCommand.isValidCommand(),
    ejectOnFail(requireEcon(500)),
    postCommandHandler
]);

//Admin commands
bot.addMessageHandler([
    restrictToRoles('Admins'),
    adminCommandHandler,
]);


bot.login();