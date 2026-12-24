import java.util.*;
import com.klef.llmq.backend.stats.*;
import com.klef.llmq.backend.detect.RegressionDetector;
public class Check {
 public static void main(String[] args) {
  System.out.println("Holm input [0.04,0.001,0.03] actual: " + Arrays.toString(HolmBonferroni.adjust(new double[]{.04,.001,.03})));
  System.out.println("Holm reference expected: [0.06,0.003,0.06]");
  System.out.println("McNemar b=550 c=550 actual: " + McNemarTest.exact(550,550) + "; expected 1");
  System.out.println("Power OR=1 actual: " + PowerAnalysis.mcNemarAnalysis(200,.2,1,.05,.8));
  try { System.out.println(Arrays.toString(PairedBootstrap.bootstrapCi(new double[]{0},new double[]{1},1,42))); }
  catch(Exception e) { System.out.println("Bootstrap one resample: " + e.getClass().getSimpleName()); }
  var policy = new RegressionDetector.GatePolicy(.05,.8,List.of(new RegressionDetector.MetricConfig("quality",true,.05,true)));
  System.out.println("One identical binary pair: " + RegressionDetector.detect(new double[][]{{1}},new double[][]{{1}},new double[][]{{}},new double[][]{{}},policy).verdict());
 }
}
