// Build with nvcc or hipcc. Capture actual native reciprocal and refinement.
#include <cstdio>
#include <cstdint>
#include <vector>
#include <cmath>
#ifdef __HIPCC__
#include <hip/hip_runtime.h>
#define GPU(x) hip##x
#else
#include <cuda_runtime.h>
#define GPU(x) cuda##x
#endif
#define CHECK(x) do { if ((x)!=GPU(Success)) { fprintf(stderr,"GPU error at line %d\n",__LINE__); return 1; } } while(0)
__global__ void capture(uint32_t* out, uint32_t base, uint32_t n){
 uint32_t i=blockIdx.x*blockDim.x+threadIdx.x;if(i>=n)return;
 float x=__uint_as_float(base+i),r;
#ifdef __HIPCC__
 r=__builtin_amdgcn_rcp(x);
#else
 asm("rcp.approx.ftz.f32 %0, %1;" : "=f"(r) : "f"(x));
#endif
 float v=fmaf(r,fmaf(-x,r,1.0f),r);
 out[2*i]=__float_as_uint(r);out[2*i+1]=__float_as_uint(v);
}
int main(){constexpr uint32_t N=1u<<23, B=1u<<20;uint32_t* d=nullptr;CHECK(GPU(Malloc)((void**)&d,2*B*sizeof(uint32_t)));std::vector<uint32_t> h(2*B);FILE* f=fopen("native-reciprocal.bin","wb");if(!f)return 1;for(uint32_t i=0;i<N;i+=B){capture<<<B/256,256>>>(d,0x3f800000u+i,B);CHECK(GPU(GetLastError)());CHECK(GPU(DeviceSynchronize)());CHECK(GPU(Memcpy)(h.data(),d,h.size()*4,GPU(MemcpyDeviceToHost)));if(fwrite(h.data(),4,h.size(),f)!=h.size())return 1;}fclose(f);CHECK(GPU(Free)(d));return 0;}
