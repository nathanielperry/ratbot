
require('dotenv').config({
    path: `./config/.env.${process.env.NODE_ENV}`
});

const Discord = require('discord.js');
const commandController = require('./commandController');
const { fetchMessageById } = require('./commandHelpers');

const cmd = commandController();
const client = new Discord.Client();

//Connect to servers
client.on('ready', () => {
    console.log(`Connected as ${client.user.tag}`);
    console.log(`Servers: `);
    client.guilds.forEach((guild) => {
        console.log(` - ${guild.name}`);
    });

    const guild = client.guilds.first();
    const initialRole = guild.roles.find(r => r.name === 'Initiated');

    const rulesMsg = fetchMessageById(guild, process.env.RULES_MESSAGE)
    .then(msg => {
        const collector = msg.createReactionCollector((reaction, user) => {
            if (reaction.emoji.name == '👍' && user.id != msg.author.id) {
                guild.fetchMember(user.id)
                .then(member => {
                    if (!member.roles.has(initialRole.id)) {
                        member.addRole(initialRole).catch(err => {
                            throw err;
                        });
                    }
                });
            }
        });
    })
});

client.on('message', (message) => {
    //Ignore bots including self.
    if (message.author.bot) return;

    //Process command if incoming message starts with '!'.
    if (message.content.startsWith('!')){
        try {
            cmd.processCommand(message);
        } catch(err) {
            if (err.name === 'commandError') {
                message.channel.send(err.message);
            } else {
                message.channel.send(`Looks like there was an uncaught error. Ping your channel admin to let them know!`)
                console.error(err);
            }
        }
    }
});

client.login(process.env.DISCORD_TOKEN);

module.exports = client;