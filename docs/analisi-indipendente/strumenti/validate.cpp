#include "engine.hpp"
#include <cstdio>
#include <string>
#include <sstream>
#include <fstream>
#include <algorithm>
#include <iostream>
using namespace mk;
static std::string ms(const Move& m){ char b[40]; int steps = m.type==0? m.steps : m.type==1?0: m.type==2?-1:-2; snprintf(b,40,"%d,%d,%d,%d",m.type,m.pos,steps,m.type==3?m.to:-1); return b; }
static S parse(std::istringstream& is){ S s; int n,op,sl,an,inv,slm,t0,pm,po,tg,who; std::string o; is>>n>>o>>op>>sl>>an>>inv>>slm>>t0>>pm>>po>>tg>>who; s.n=n; for(int i=0;i<n;i++) s.o[i]=o[i]-'0'; s.op=op; s.sl=sl; s.an=an; s.inv=inv; s.slm=slm; s.t0=t0; s.pm=pm; s.po=po; s.target=tg; s.who=who; return s; }
static std::string cs(const S& s){ std::ostringstream os; os<<int(s.n)<<' '; for(int i=0;i<s.n;i++) os<<int(s.o[i]); os<<' '<<int(s.op)<<' '<<int(s.sl)<<' '<<int(s.an)<<' '<<int(s.inv)<<' '<<int(s.slm)<<' '<<int(s.t0)<<' '<<int(s.pm)<<' '<<int(s.po)<<' '<<int(s.target)<<' '<<int(s.who); return os.str(); }
int main(int argc,char**argv){
  std::ifstream f(argv[1]); std::string line; long cntStuck=0,cntWake=0,ok=0,bad=0, cntOver=0, cntSkip=0, cntLap=0;
  std::vector<Move> mv;
  while(std::getline(f,line)){
    auto p1=line.find("|M "), p2=line.find("|C "), p3=line.find('|',p2+1);
    std::istringstream is(line.substr(2,p1-2)); S s=parse(is);
    genMoves(s,mv,false); std::vector<std::string> mine; for(auto&m:mv) mine.push_back(ms(m)); std::sort(mine.begin(),mine.end());
    std::string mj; for(size_t i=0;i<mine.size();i++){ if(i) mj+=' '; mj+=mine[i]; }
    std::string theirs=line.substr(p1+3,p2-p1-3);
    std::string ch=line.substr(p2+3,p3-p2-3);
    std::string res=line.substr(p3+1);
    bool good = (mj==theirs);
    if(!good && bad<5) std::cerr<<"MOSSE diverse\n "<<line<<"\n mie: "<<mj<<"\n";
    // applica la scelta
    Move c{}; for(auto&m:mv) if(ms(m)==ch) c=m;
    Out r=apply(s,c);
    std::string mr = r.over? ("OVER "+std::to_string(r.prevWins?1:0)) : ("NEXT "+cs(r.s));
    // TS: lo slm non si canonicalizza; confronto diretto
    if(mr!=res){ good=false; if(bad<5) std::cerr<<"STATO diverso\n "<<line<<"\n mio: "<<mr<<"\n"; }
    if(r.lapEnd>=0 && c.type==2) cntStuck++; if(r.lapEnd==0 && c.type==0) cntWake++; if(r.over) cntOver++; if(r.skipped) cntSkip++; if(r.lapEnd>=0) cntLap++;
    good?ok++:bad++;
  }
  printf("transizioni verificate: %ld, discrepanze: %ld (fine partita %ld, fine giro %ld, salti di turno %ld, rabbia-blocco %ld, vittoria-al-risveglio %ld)\n",ok,bad,cntOver,cntLap,cntSkip,cntStuck,cntWake);
}
