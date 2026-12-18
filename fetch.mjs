import fs from 'node:fs';
if(!process.env.GITHUB_TOKEN){console.log('No GITHUB_TOKEN; using cached or sample data.');process.exit(0)}
const {username}=JSON.parse(fs.readFileSync('profile/config.json'));
let cursor=null,data,stars=0,languages={};
do{
 const {data:result,errors}=await (await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:`Bearer ${process.env.GITHUB_TOKEN}`},body:JSON.stringify({variables:{username,cursor},query:`query($username:String!,$cursor:String){user(login:$username){followers{totalCount} contributionsCollection{totalCommitContributions totalPullRequestContributions totalIssueContributions contributionCalendar{weeks{contributionDays{date contributionCount}}}} repositories(first:50,after:$cursor,privacy:PUBLIC,ownerAffiliations:[OWNER]){totalCount pageInfo{hasNextPage endCursor} nodes{stargazerCount languages(first:100){edges{size node{name}}}}}}}`})})).json();
 if(errors)throw Error(JSON.stringify(errors));
 const {followers,contributionsCollection:c,repositories:r}=result.user;
 for(const repo of r.nodes){stars+=repo.stargazerCount;for(const {node,size} of repo.languages.edges)languages[node.name]=(languages[node.name]||0)+size}
 data={username,followers:followers.totalCount,stats:[c.totalCommitContributions,c.totalPullRequestContributions,c.totalIssueContributions,stars,r.totalCount],languages,days:c.contributionCalendar.weeks.flatMap(w=>w.contributionDays.map(d=>[d.date,d.contributionCount]))};cursor=r.pageInfo.hasNextPage?r.pageInfo.endCursor:null;
}while(cursor);
fs.mkdirSync('profile/data',{recursive:true});fs.writeFileSync('profile/data/github.json',JSON.stringify(data));
