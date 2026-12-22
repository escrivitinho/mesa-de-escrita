import com.fasterxml.jackson.databind.ObjectMapper;
import org.languagetool.*;import org.languagetool.rules.*;import org.languagetool.rules.patterns.*;
import org.languagetool.tagging.disambiguation.rules.*;
import java.io.*;import java.lang.reflect.*;import java.util.*;import java.util.regex.Pattern;
// Exporta as regras já interpretadas pelo LanguageTool (entidades, grupos, frases e referências resolvidas) para JSON.
public class Exporta{
 // O LanguageTool guarda "[.]" como "." depois de simplificar: aí o ponto é um ponto, não uma expressão.
 static boolean literal(Object sm,String pat)throws Exception{var m=sm.getClass().getMethod("getPossibleValues");m.setAccessible(true);var v=(java.util.Set<?>)m.invoke(sm);return v!=null&&v.size()==1&&v.contains(pat);}
 static Object g(Object o,String n)throws Exception{for(Class<?> c=o.getClass();c!=null;c=c.getSuperclass())try{Field f=c.getDeclaredField(n);f.setAccessible(true);return f.get(o);}catch(NoSuchFieldException e){}throw new NoSuchFieldException(n);}
 static Object call(Object o,String n)throws Exception{for(Class<?> c=o.getClass();c!=null;c=c.getSuperclass())try{Method m=c.getDeclaredMethod(n);m.setAccessible(true);return m.invoke(o);}catch(NoSuchMethodException e){}throw new NoSuchMethodException(n);}
 static String rx(Pattern p){return p==null?null:((p.flags()&Pattern.CASE_INSENSITIVE)!=0?"(?i)":"")+p.pattern();}
 static Map<String,Object> match(Match m)throws Exception{if(m==null)return null;var r=new LinkedHashMap<String,Object>();
  put(r,"p",m.getPosTag());if(m.isPostagRegexp())r.put("pr",1);put(r,"rm",rx(m.getRegexMatch()));put(r,"rr",m.getRegexReplace());put(r,"pp",m.getPosTagReplace());
  if(m.getCaseConversionType()!=Match.CaseConversion.NONE)r.put("cc",m.getCaseConversionType().name());if(m.getIncludeSkipped()!=Match.IncludeRange.NONE)r.put("is",m.getIncludeSkipped().name());
  if(m.setsPos())r.put("sp",1);if(m.checksSpelling())r.put("ck",1);if(m.isStaticLemma())r.put("sl",1);put(r,"l",m.getLemma());r.put("n",m.getTokenRef());if(m.isInMessageOnly())r.put("mo",1);return r;}
 static void put(Map<String,Object> m,String k,Object v){if(v!=null)m.put(k,v);}
 static Map<String,Object> tok(PatternToken t)throws Exception{var r=new LinkedHashMap<String,Object>();int f=((Short)g(t,"flags"))&0xffff;r.put("f",f);
  Object sm=g(t,"textMatcher");String pat=(String)g(sm,"pattern");if(!pat.isEmpty()){r.put("t",pat);if((Boolean)g(sm,"isRegExp")&&!literal(sm,pat))r.put("r",1);}if((Boolean)g(sm,"caseSensitive"))r.put("cs",1);
  Object pos=g(t,"posToken");if(pos!=null&&g(pos,"posTag")!=null){r.put("p",g(pos,"posTag"));if(g(pos,"posPattern")!=null)r.put("pr",1);if((Boolean)g(pos,"negation"))r.put("pn",1);if((Boolean)g(pos,"posUnknown"))r.put("pu",1);}
  else if(pos!=null&&(Boolean)g(pos,"negation"))r.put("pn",1);
  int sk=((Byte)g(t,"skip"));if(sk!=0)r.put("s",sk);int mx=((Byte)g(t,"maxOccurrence"));if(mx!=1)r.put("m",mx);
  Object rf=g(t,"rareFields");if(rf!=null){
   var ex=(PatternToken[])g(rf,"currentAndNextExceptions");if(ex.length>0)r.put("x",toks(Arrays.asList(ex)));ex=(PatternToken[])g(rf,"previousExceptions");if(ex.length>0)r.put("xp",toks(Arrays.asList(ex)));
   var l=(List<PatternToken>)g(rf,"andGroupList");if(l!=null)r.put("and",toks(l));l=(List<PatternToken>)g(rf,"orGroupList");if(l!=null)r.put("or",toks(l));
   put(r,"u",g(rf,"unificationFeatures"));put(r,"ph",g(rf,"phraseName"));Object tr=g(rf,"tokenReference");if(tr!=null)r.put("ref",match((Match)tr));
   Object ch=g(rf,"chunkTag");if(ch!=null){r.put("c",((org.languagetool.chunking.ChunkTag)ch).getChunkTag());if(((org.languagetool.chunking.ChunkTag)ch).isRegexp())r.put("cr",1);}}
  return r;}
 static List<Object> toks(List<PatternToken> l)throws Exception{var r=new ArrayList<Object>();for(var t:l)r.add(tok(t));return r;}
 static Map<String,Object> hint(Object h)throws Exception{var r=new LinkedHashMap<String,Object>();r.put("v",g(h,"lowerCaseValues"));r.put("i",g(h,"tokenIndex"));if((Boolean)g(h,"inflected"))r.put("l",1);return r;}
 static Map<String,Object> base(AbstractPatternRule r)throws Exception{var o=new LinkedHashMap<String,Object>();o.put("id",r.getFullId());o.put("tk",toks(r.getPatternTokens()));
  Object[] th=(Object[])g(r,"tokenHints");if(th!=null)o.put("h",hint(th[0]));Object a=g(r,"anchorHint");if(a!=null)o.put("a",hint(a));
  if(r.getStartPositionCorrection()!=0)o.put("sc",r.getStartPositionCorrection());if(r.getEndPositionCorrection()!=0)o.put("ec",r.getEndPositionCorrection());
  if((Boolean)g(r,"testUnification"))o.put("tu",1);if((Boolean)g(r,"groupsOrUnification"))o.put("gu",1);if((Boolean)g(r,"sentStart"))o.put("ss",1);
  if(r.getFilter()!=null){o.put("fl",r.getFilter().getClass().getSimpleName());o.put("fa",g(r,"filterArgs"));}
  var ap=r.getAntiPatterns();if(ap!=null&&!ap.isEmpty()){var l=new ArrayList<Object>();for(var x:ap)l.add(dis(x));o.put("ap",l);}
  return o;}
 static Map<String,Object> dis(DisambiguationPatternRule r)throws Exception{var o=base(r);o.put("ac",r.getAction().name());put(o,"dp",r.getDisambiguatedPOS());put(o,"me",match(r.getMatchElement()));
  if(r.getNewTokenReadings()!=null){var l=new ArrayList<Object>();for(var t:r.getNewTokenReadings())l.add(Arrays.asList(t.getToken(),t.getPOSTag(),t.getLemma()));o.put("nr",l);}
  if(r.getAction()==DisambiguationPatternRule.DisambiguatorAction.IMMUNIZE){o.remove("id");o.remove("ac");}return o;}
 static List<Object> ms(Object l)throws Exception{var r=new ArrayList<Object>();if(l!=null)for(var m:(List<Match>)l)r.add(match(m));return r;}
 static Object unif(Object u)throws Exception{var o=new LinkedHashMap<String,Object>();for(var e:((Map<?,?>)g(u,"equivalenceTypes")).entrySet())o.put((String)g(e.getKey(),"feature")+"|"+g(e.getKey(),"type"),tok((PatternToken)e.getValue()));return Map.of("t",o,"f",g(u,"equivalenceFeatures"));}
 public static void main(String[] a)throws Exception{
  Language L=Languages.getLanguageForShortCode("pt-BR");JLanguageTool lt=new JLanguageTool(L);var out=new LinkedHashMap<String,Object>();
  var rs=new ArrayList<Object>();var outras=new LinkedHashMap<String,Object>();
  for(Rule r:lt.getAllRules()){boolean pk=r.getTags().contains(Tag.picky);
   if(r instanceof RegexPatternRule x){var o=new LinkedHashMap<String,Object>();o.put("id",x.getFullId());o.put("rx",rx(x.getPattern()));o.put("cat",r.getCategory().getId().toString());o.put("off",r.isDefaultOff());o.put("pk",pk);o.put("mg",g(x,"markGroup"));o.put("msg",x.getMessage());o.put("out",g(x,"suggestionsOutMsg"));o.put("sm",ms(g(x,"suggestionMatches")));o.put("smo",ms(g(x,"suggestionMatchesOutMsg")));o.put("d",r.getDescription());Object rf=g(x,"regexFilter");if(rf!=null)o.put("fl",rf.getClass().getSimpleName());rs.add(o);}
   else if(r instanceof PatternRule x){var o=base(x);o.put("cat",r.getCategory().getId().toString());o.put("off",r.isDefaultOff());o.put("pk",pk);o.put("msg",x.getMessage());o.put("sh",g(x,"shortMessage"));o.put("out",g(x,"suggestionsOutMsg"));o.put("sm",ms(g(x,"suggestionMatches")));o.put("smo",ms(g(x,"suggestionMatchesOutMsg")));o.put("d",r.getDescription());
    o.put("pri",L.getRulePriority(r));if(!x.isAdjustSuggestionCase())o.put("nac",1);if((Boolean)g(x,"interpretPosTagsPreDisambiguation"))o.put("pre",1);if((Boolean)g(x,"useList")){o.put("el",g(x,"elementNo"));}rs.add(o);}
   else outras.put(r.getId(),L.getRulePriority(r));}
  out.put("regras",rs);out.put("prioridades",outras);
  Object h=L.getDisambiguator();Object d=g(h,"disambiguator");Object rset=g(d,"disambiguationRules");var ds=new ArrayList<Object>();
  for(Object r:(Iterable<?>)call(rset,"allRules"))ds.add(dis((DisambiguationPatternRule)r));out.put("des",ds);
  out.put("un",unif(L.getUnifier()));out.put("und",unif(L.getDefaultLanguageVariant().getDisambiguationUnifier()));
  new ObjectMapper().writeValue(new File(a[0]),out);System.out.println(rs.size()+" "+ds.size());
 }}
