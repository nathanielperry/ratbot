import Middleware from './util/middleware.js';
import Discord, { GatewayIntentBits, Partials } from 'discord.js';
import Database from './util/db.js';
import { CronJob } from 'cron';
import * as dfns from 'date-fns';
import events from './util/event.js';

//Temporary solution to catch promise errors.
//TODO: Refactor error handling to account for async commands.
process.on('unhandledRejection', (err) => {
    if (err.name === 'userError') {
        err.message.channel.send(err.errorMessage);
    } else {
        // err.message.channel.send(`Looks like there was an uncaught error. Ping your channel admin to let them know!`)
        console.error(err);
    }
});

class Bot {
    constructor() {
        this.client = new Discord.Client({
            intents: [
                GatewayIntentBits.Guilds,
                GatewayIntentBits.GuildMessages,
                GatewayIntentBits.MessageContent,
                GatewayIntentBits.GuildMessageReactions,
                GatewayIntentBits.DirectMessages,
                GatewayIntentBits.DirectMessageReactions
            ],
            partials: [Partials.Message, Partials.Channel, Partials.Reaction]
        });
        this.handlers = new Middleware();
        this.db = new Database(process.env.MONGODB);

        //Setup event listeners
        this.client.on('ready', () => {
            console.log(`Connected as ${this.client.user.tag}.`);
            console.log(`Servers: `);
            this.client.guilds.cache.forEach((guild) => {
                console.log(` - ${guild.name}`);

                //Create reaction collector for rules acceptance
                if (process.env.RULES_CHANNEL && process.env.RULES_MESSAGE) {
                    const rulesChannel = this.client.channels.cache.get(process.env.RULES_CHANNEL);
                    if (rulesChannel) {
                        rulesChannel.messages.fetch(process.env.RULES_MESSAGE)
                        .then(message => {
                            const collector = message.createReactionCollector({ filter: (reaction) => {
                                return reaction.emoji.name === '👍';
                            }});
            
                            collector.on('collect', (reaction, user) => {
                                if (user.bot) return;
                                guild.members.fetch(user.id)
                                .then(member => {
                                    const role = guild.roles.cache.find(role => role.name === process.env.RULES_ROLE);
                                    if (role) member.roles.add(role);
                                });
                            });
                        }).catch(console.error);
                    }
                }
            });
            events.emit('bot-connected');
        });
        
        this.client.on('messageCreate', (message) => {
            try {
                this.handlers.run(message);
            } catch (err) {
                if (err.name === 'userError') {
                    message.channel.send(err.message);
                } else {
                    message.channel.send(`Looks like there was an uncaught error. Ping your channel admin to let them know!`)
                    console.error(err);
                }
            }
        });
    }

    addMessageHandler(subHandlers, ejectHandler) {
        //Create new handler stack
        const handler = new Middleware();
        subHandlers.forEach(h => {
            handler.use(h);
        });

        //Add to main handler stack.
        this.handlers.use((message, next) => {
            const result = handler.run(message);
            //If handler is ejected, run ejectHandler instead of next subHandler.
            if (!result.ejected) {
                next();
            } else if (ejectHandler) {
                ejectHandler(message, next);
            } else {
                return false;
            }
        });
    }

    redirect(subHandlers) {
        //Create and run new handler / redirect
        const handler = new Middleware();
        subHandlers.forEach(h => {
            handler.use(h);
        });

        handler.run(message);
    }

    addScheduledTask(title, time, fn) {
        const job = new CronJob(time, function() {
            console.log(`-- Running Scheduled Task: ${title} @ ${dfns.format(Date.now(), 'h:mm:ss')} --`);
            fn();
        }, null, true);
    }

    login() {
        this.client.login(process.env.DISCORD_TOKEN);
    }
}

export default Bot;