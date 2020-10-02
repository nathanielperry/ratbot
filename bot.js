const Middleware = require('./util/middleware');
const Discord = require('discord.js');

class Bot {
    constructor() {
        this.client = new Discord.Client();
        this.handlers = new Middleware();

        //Setup event listeners
        this.client.on('ready', () => {
            console.log(`Connected as ${this.client.user.tag}`);
            console.log(`Servers: `);
            this.client.guilds.forEach((guild) => {
                //Log guild name
                console.log(` - ${guild.name}`);

                //Create reaction collector for rules acceptance
                const rulesChannel = this.client.channels.get(process.env.RULES_CHANNEL);
                rulesChannel.fetchMessage(process.env.RULES_MESSAGE)
                .then(message => {
                    const collector = message.createReactionCollector((reaction) => {
                        return reaction.emoji.name === '👍';
                    });
    
                    collector.on('collect', reaction => {
                        guild.fetchMember(reaction.users.last())
                        .then(member => {
                            const role = (guild.roles.find(role => role.name === process.env.RULES_ROLE));
                            member.addRole(role);
                        });
                    });
                });
            });

        });
        
        this.client.on('message', (message) => {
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

    addMessageHandler(subHandlers) {
        //Create new handler stack
        const handler = new Middleware();
        subHandlers.forEach(h => {
            handler.use(h);
        });

        //Add to main handler stack.
        this.handlers.use((message, next) => {
            handler.run(message);
            next();
        });
    }

    login() {
        this.client.login(process.env.DISCORD_TOKEN);
    }
}

module.exports = Bot;