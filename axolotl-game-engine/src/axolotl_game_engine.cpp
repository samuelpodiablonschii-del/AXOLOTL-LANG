#include "../include/axolotl_game_engine.h"
#include <algorithm>
#include <cmath>
#include <memory>
#include <new>
#include <thread>
#include <limits>
#include <mutex>
#include <vector>
#include <unordered_map>
#if defined(AXOLOTL_ENGINE_HAS_JOLT)
#include <Jolt/Jolt.h>
#include <Jolt/RegisterTypes.h>
#include <Jolt/Physics/PhysicsSystem.h>
#include <Jolt/Physics/Body/BodyCreationSettings.h>
#include <Jolt/Physics/Collision/Shape/BoxShape.h>
#include <Jolt/Physics/Collision/Shape/SphereShape.h>
#include <Jolt/Physics/Collision/BroadPhase/BroadPhaseLayer.h>
#include <Jolt/Physics/Collision/ObjectLayer.h>
#include <Jolt/Physics/Collision/ObjectVsBroadPhaseLayerFilter.h>
#include <Jolt/Physics/Collision/ObjectLayerPairFilter.h>
#include <Jolt/Physics/Body/BodyInterface.h>
#include <Jolt/Core/TempAllocator.h>
#include <Jolt/Core/JobSystemThreadPool.h>
#endif
#if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
#include <raylib.h>
#endif
namespace{
    constexpr float kEpsilon=1.0e-8f;
    float quat_dot(axolotl_quat a,axolotl_quat b){
        return a.x*b.x+a.y*b.y+a.z*b.z+a.w*b.w;
    }
    axolotl_quat quat_normalize(axolotl_quat q){
        const float n=std::sqrt(quat_dot(q,q));
        if(n<=kEpsilon)return{
            0,0,0,1
        }
        ;
        return{
            q.x/n,q.y/n,q.z/n,q.w/n
        }
        ;
    }
    #if defined(AXOLOTL_ENGINE_HAS_JOLT)
    namespace Layers{
        static constexpr JPH::ObjectLayer NonMoving=0,Moving=1;
        static constexpr JPH::uint Count=2;
        static constexpr JPH::BroadPhaseLayer NonMovingBroad(0),MovingBroad(1);
        class BroadPhase final:public JPH::BroadPhaseLayerInterface{
            public:
            JPH::uint GetNumBroadPhaseLayers()const override{
                return Count;
            }
            JPH::BroadPhaseLayer GetBroadPhaseLayer(JPH::ObjectLayer layer)const override{
                return layer==NonMoving?NonMovingBroad:MovingBroad;
            }
            #if defined(JPH_EXTERNAL_PROFILE) || defined(JPH_PROFILE_ENABLED)
            const char*GetBroadPhaseLayerName(JPH::BroadPhaseLayer layer)const override{
                return layer==NonMovingBroad?"NON_MOVING":"MOVING";
            }
            #endif
        }
        ;
        class ObjectVsBroadPhase final:public JPH::ObjectVsBroadPhaseLayerFilter{
            public:
            bool ShouldCollide(JPH::ObjectLayer layer,JPH::BroadPhaseLayer broad)const override{
                return layer==Moving||broad==MovingBroad;
            }
        }
        ;
        class ObjectPair final:public JPH::ObjectLayerPairFilter{
            public:
            bool ShouldCollide(JPH::ObjectLayer a,JPH::ObjectLayer b)const override{
                return a==Moving||b==Moving;
            }
        }
        ;
    }
    #endif
}
struct axolotl_engine{
    struct FallbackBody{
        axolotl_vec3 position{},velocity{},half_extent{};
        float inverse_mass=0;
        bool is_static=false;
    };
    struct FallbackProxy{
        FallbackBody* body=nullptr;
        float min_x=0,max_x=0,min_y=0,max_y=0,min_z=0,max_z=0;
    };
    std::vector<FallbackProxy> broadphase_proxies;
    axolotl_fixed_clock clock{
    }
    ;
    axolotl_vec3 gravity{
        0,-9.81f,0
    }
    ;
    uint32_t next_body_id=1;
    std::unordered_map<uint32_t,FallbackBody>fallback_bodies;
    #if defined(AXOLOTL_ENGINE_HAS_JOLT)
    std::unique_ptr<JPH::TempAllocatorImpl>temp_allocator;
    std::unique_ptr<JPH::JobSystemThreadPool>job_system;
    Layers::BroadPhase broad_phase;
    Layers::ObjectVsBroadPhase object_vs_broad_phase;
    Layers::ObjectPair object_pair;
    std::unordered_map<uint32_t,JPH::BodyID>bodies;
    JPH::PhysicsSystem physics;
    #endif
    #if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
    std::unordered_map<int,Model>models;
    int next_model_id=1;
    axolotl_camera3d camera{
        {
            0,5,10
        }
        ,{
            0,0,0
        }
        ,{
            0,1,0
        }
        ,45.0f,0
    }
    ;
    bool window_open=false;
    #endif
}
;
extern "C"{
    axolotl_vec3 axolotl_vec3_add(axolotl_vec3 a,axolotl_vec3 b){
        return{
            a.x+b.x,a.y+b.y,a.z+b.z
        }
        ;
    }
    axolotl_vec3 axolotl_vec3_sub(axolotl_vec3 a,axolotl_vec3 b){
        return{
            a.x-b.x,a.y-b.y,a.z-b.z
        }
        ;
    }
    axolotl_vec3 axolotl_vec3_scale(axolotl_vec3 v,float s){
        return{
            v.x*s,v.y*s,v.z*s
        }
        ;
    }
    float axolotl_vec3_dot(axolotl_vec3 a,axolotl_vec3 b){
        return a.x*b.x+a.y*b.y+a.z*b.z;
    }
    axolotl_vec3 axolotl_vec3_cross(axolotl_vec3 a,axolotl_vec3 b){
        return{
            a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x
        }
        ;
    }
    float axolotl_vec3_length(axolotl_vec3 v){
        return std::sqrt(axolotl_vec3_dot(v,v));
    }
    axolotl_vec3 axolotl_vec3_normalize(axolotl_vec3 v){
        float n=axolotl_vec3_length(v);
        return n>kEpsilon?axolotl_vec3_scale(v,1.0f/n):axolotl_vec3{
            0,0,0
        }
        ;
    }
    axolotl_quat axolotl_quat_identity(void){
        return{
            0,0,0,1
        }
        ;
    }
    axolotl_quat axolotl_quat_from_axis_angle(axolotl_vec3 axis,float radians){
        axis=axolotl_vec3_normalize(axis);
        if(axolotl_vec3_length(axis)<=kEpsilon)return axolotl_quat_identity();
        const float half=radians*0.5f,s=std::sin(half);
        return quat_normalize({
            axis.x*s,axis.y*s,axis.z*s,std::cos(half)
        }
        );
    }
    axolotl_quat axolotl_quat_multiply(axolotl_quat a,axolotl_quat b){
        return quat_normalize({
            a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,
            a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,
            a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w,
            a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z
        }
        );
    }
    axolotl_vec3 axolotl_quat_rotate_vec3(axolotl_quat q,axolotl_vec3 v){
        q=quat_normalize(q);
        axolotl_vec3 u{
            q.x,q.y,q.z
        }
        ;
        axolotl_vec3 uv=axolotl_vec3_cross(u,v),uuv=axolotl_vec3_cross(u,uv);
        return axolotl_vec3_add(v,axolotl_vec3_add(axolotl_vec3_scale(uv,2*q.w),axolotl_vec3_scale(uuv,2)));
    }
    axolotl_mat4 axolotl_mat4_identity(void){
        axolotl_mat4 r{
        }
        ;
        r.m[0]=r.m[5]=r.m[10]=r.m[15]=1;
        return r;
    }
    axolotl_mat4 axolotl_mat4_translation(axolotl_vec3 v){
        axolotl_mat4 r=axolotl_mat4_identity();
        r.m[12]=v.x;
        r.m[13]=v.y;
        r.m[14]=v.z;
        return r;
    }
    axolotl_mat4 axolotl_mat4_scale(axolotl_vec3 v){
        axolotl_mat4 r{
        }
        ;
        r.m[0]=v.x;
        r.m[5]=v.y;
        r.m[10]=v.z;
        r.m[15]=1;
        return r;
    }
    axolotl_mat4 axolotl_mat4_from_quat(axolotl_quat q){
        q=quat_normalize(q);
        const float xx=q.x*q.x,yy=q.y*q.y,zz=q.z*q.z;
        const float xy=q.x*q.y,xz=q.x*q.z,yz=q.y*q.z,wx=q.w*q.x,wy=q.w*q.y,wz=q.w*q.z;
        axolotl_mat4 r=axolotl_mat4_identity();
        r.m[0]=1-2*(yy+zz);
        r.m[1]=2*(xy+wz);
        r.m[2]=2*(xz-wy);
        r.m[4]=2*(xy-wz);
        r.m[5]=1-2*(xx+zz);
        r.m[6]=2*(yz+wx);
        r.m[8]=2*(xz+wy);
        r.m[9]=2*(yz-wx);
        r.m[10]=1-2*(xx+yy);
        return r;
    }
    axolotl_mat4 axolotl_mat4_perspective(float fov,float aspect,float near_plane,float far_plane){
        axolotl_mat4 r{
        }
        ;
        if(!std::isfinite(fov)||!std::isfinite(aspect)||!std::isfinite(near_plane)||!std::isfinite(far_plane)||fov<=0||fov>=3.14159265f||aspect<=0||near_plane<=0||far_plane<=near_plane)return r;
        const float f=1.0f/std::tan(fov*0.5f);
        r.m[0]=f/aspect;
        r.m[5]=f;
        r.m[10]=(far_plane+near_plane)/(near_plane-far_plane);
        r.m[11]=-1;
        r.m[14]=(2*far_plane*near_plane)/(near_plane-far_plane);
        return r;
    }
    axolotl_mat4 axolotl_mat4_look_at(axolotl_vec3 eye,axolotl_vec3 target,axolotl_vec3 up){
        const axolotl_vec3 forward=axolotl_vec3_normalize(axolotl_vec3_sub(target,eye));
        const axolotl_vec3 side=axolotl_vec3_normalize(axolotl_vec3_cross(forward,up));
        const axolotl_vec3 corrected_up=axolotl_vec3_cross(side,forward);
        axolotl_mat4 r=axolotl_mat4_identity();
        r.m[0]=side.x;
        r.m[4]=side.y;
        r.m[8]=side.z;
        r.m[1]=corrected_up.x;
        r.m[5]=corrected_up.y;
        r.m[9]=corrected_up.z;
        r.m[2]=-forward.x;
        r.m[6]=-forward.y;
        r.m[10]=-forward.z;
        r.m[12]=-axolotl_vec3_dot(side,eye);
        r.m[13]=-axolotl_vec3_dot(corrected_up,eye);
        r.m[14]=axolotl_vec3_dot(forward,eye);
        return r;
    }
    axolotl_mat4 axolotl_mat4_multiply(axolotl_mat4 a,axolotl_mat4 b){
        axolotl_mat4 r{
        }
        ;
        for(int c=0;c<4;++c)for(int row=0;row<4;++row)for(int k=0;k<4;++k)
        r.m[c*4+row]+=a.m[k*4+row]*b.m[c*4+k];
        return r;
    }
    axolotl_vec3 axolotl_mat4_transform_point(axolotl_mat4 m,axolotl_vec3 p){
        float x=m.m[0]*p.x+m.m[4]*p.y+m.m[8]*p.z+m.m[12];
        float y=m.m[1]*p.x+m.m[5]*p.y+m.m[9]*p.z+m.m[13];
        float z=m.m[2]*p.x+m.m[6]*p.y+m.m[10]*p.z+m.m[14];
        float w=m.m[3]*p.x+m.m[7]*p.y+m.m[11]*p.z+m.m[15];
        if(std::abs(w)>kEpsilon&&std::abs(w-1)>kEpsilon)return{
            x/w,y/w,z/w
        }
        ;
        return{
            x,y,z
        }
        ;
    }
    int axolotl_fixed_clock_init(axolotl_fixed_clock*c,double hz,uint32_t cap){
        if(!c||!std::isfinite(hz)||hz<=0||hz>1000||cap==0)return 0;
        c->fixed_delta=1.0/hz;
        c->accumulator=0;
        c->max_frame_delta=0.25;
        c->max_substeps=cap;
        return 1;
    }
    uint32_t axolotl_fixed_clock_advance(axolotl_fixed_clock*c,double dt){
        if(!c||c->fixed_delta<=0||!std::isfinite(dt)||dt<0)return 0;
        c->accumulator+=std::min(dt,c->max_frame_delta);
        const double cap=c->fixed_delta*c->max_substeps;
        c->accumulator=std::min(c->accumulator,cap);
        uint32_t steps=0;
        while(c->accumulator+1e-12>=c->fixed_delta&&steps<c->max_substeps){
            c->accumulator-=c->fixed_delta;
            ++steps;
        }
        return steps;
    }
    double axolotl_fixed_clock_alpha(const axolotl_fixed_clock*c){
        return!c||c->fixed_delta<=0?0:std::clamp(c->accumulator/c->fixed_delta,0.0,1.0);
    }
    axolotl_engine_config axolotl_engine_default_config(void){
        return{
            {
                0,-9.81f,0
            }
            ,60.0,8,65536,0
        }
        ;
    }
    axolotl_engine*axolotl_engine_create(const axolotl_engine_config*input){
        axolotl_engine_config c=input?*input:axolotl_engine_default_config();
        std::unique_ptr<axolotl_engine>e(new(std::nothrow)axolotl_engine());
        if(!e)return nullptr;
        if(!axolotl_fixed_clock_init(&e->clock,c.fixed_hz>0?c.fixed_hz:60.0,c.max_substeps?c.max_substeps:8))return nullptr;
        if(!std::isfinite(c.gravity.x)||!std::isfinite(c.gravity.y)||!std::isfinite(c.gravity.z))return nullptr;
        e->gravity=c.gravity;
        #if !defined(AXOLOTL_ENGINE_HAS_JOLT)
        const size_t body_capacity=std::min<size_t>(c.max_bodies?c.max_bodies:65536u,1000000u);
        e->fallback_bodies.reserve(body_capacity);
        e->broadphase_proxies.reserve(body_capacity);
        #endif
        #if defined(AXOLOTL_ENGINE_HAS_JOLT)
        static std::once_flag jolt_once;
        std::call_once(jolt_once,[]{
            JPH::RegisterDefaultAllocator();JPH::Factory::sInstance=new JPH::Factory();JPH::RegisterTypes();
        }
        );
        e->temp_allocator.reset(new(std::nothrow)JPH::TempAllocatorImpl(16*1024*1024));
        const unsigned hw=std::thread::hardware_concurrency();
        const int workers=static_cast<int>(c.worker_threads?c.worker_threads:(hw>1?hw-1:1));
        e->job_system.reset(new(std::nothrow)JPH::JobSystemThreadPool(JPH::cMaxPhysicsJobs,JPH::cMaxPhysicsBarriers,workers));
        if(!e->temp_allocator||!e->job_system)return nullptr;
        e->physics.Init(std::max<uint32_t>(c.max_bodies,1024),0,65536,65536,
        e->broad_phase,e->object_vs_broad_phase,e->object_pair);
        e->physics.SetGravity(JPH::Vec3(c.gravity.x,c.gravity.y,c.gravity.z));
        #endif
        return e.release();
    }
    void axolotl_engine_destroy(axolotl_engine*e){
        if(!e)return;
        #if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
        for(auto&m:e->models)if(IsModelValid(m.second))UnloadModel(m.second);
        if(e->window_open)CloseWindow();
        #endif
        delete e;
    }
    int axolotl_engine_has_physics(const axolotl_engine*engine){
        return engine?1:0;
    }
    int axolotl_engine_has_renderer(const axolotl_engine*){
        #if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
        return 1;
        #else
        return 0;
        #endif
    }
    uint32_t axolotl_engine_add_body(axolotl_engine*e,axolotl_engine_shape shape,axolotl_vec3 p,axolotl_vec3 d,float mass,int is_static){
        #if defined(AXOLOTL_ENGINE_HAS_JOLT)
        if(!e||!std::isfinite(mass)||mass<0||!std::isfinite(p.x)||!std::isfinite(p.y)||!std::isfinite(p.z)||!std::isfinite(d.x)||!std::isfinite(d.y)||!std::isfinite(d.z))return 0;
        JPH::ShapeRefC s;
        if(shape==AXOLOTL_ENGINE_BOX){
            if(d.x<=0||d.y<=0||d.z<=0)return 0;
            s=new JPH::BoxShape(JPH::Vec3(d.x*0.5f,d.y*0.5f,d.z*0.5f));
        }
        else if(shape==AXOLOTL_ENGINE_SPHERE){
            if(d.x<=0)return 0;
            s=new JPH::SphereShape(d.x);
        }
        else return 0;
        const auto layer=is_static?Layers::NonMoving:Layers::Moving;
        const auto motion=is_static?JPH::EMotionType::Static:JPH::EMotionType::Dynamic;
        JPH::BodyCreationSettings settings(s,JPH::RVec3(p.x,p.y,p.z),JPH::Quat::sIdentity(),motion,layer);
        if(!is_static){
            if(mass<=0.0f)return 0;
            settings.mOverrideMassProperties=JPH::EOverrideMassProperties::CalculateInertia;
            settings.mMassPropertiesOverride.mMass=mass;
        }
        auto&bi=e->physics.GetBodyInterface();
        JPH::Body*body=bi.CreateBody(settings);
        if(!body)return 0;
        JPH::BodyID native=body->GetID();
        bi.AddBody(native,is_static?JPH::EActivation::DontActivate:JPH::EActivation::Activate);
        const uint32_t id=e->next_body_id++;
        e->bodies.emplace(id,native);
        return id;
        #else
        if(!e||!std::isfinite(mass)||mass<0||!std::isfinite(p.x)||!std::isfinite(p.y)||!std::isfinite(p.z)||!std::isfinite(d.x)||!std::isfinite(d.y)||!std::isfinite(d.z))return 0;
        if((shape!=AXOLOTL_ENGINE_BOX&&shape!=AXOLOTL_ENGINE_SPHERE)||d.x<=0||
        (shape==AXOLOTL_ENGINE_BOX&&(d.y<=0||d.z<=0))||(!is_static&&mass<=0))return 0;
        axolotl_engine::FallbackBody body{
        }
        ;
        body.position=p;
        body.is_static=is_static;
        body.inverse_mass=is_static?0.0f:1.0f/mass;
        body.half_extent=shape==AXOLOTL_ENGINE_BOX?axolotl_vec3{
            d.x*.5f,d.y*.5f,d.z*.5f
        }
        :axolotl_vec3{
            d.x,d.x,d.x
        }
        ;
        const uint32_t id=e->next_body_id++;
        e->fallback_bodies.emplace(id,body);
        return id;
        #endif
    }
    int axolotl_engine_set_velocity(axolotl_engine*e,uint32_t id,axolotl_vec3 v){
        #if defined(AXOLOTL_ENGINE_HAS_JOLT)
        if(!e||!std::isfinite(v.x)||!std::isfinite(v.y)||!std::isfinite(v.z))return 0;
        auto i=e->bodies.find(id);
        if(i==e->bodies.end())return 0;
        e->physics.GetBodyInterface().SetLinearVelocity(i->second,JPH::Vec3(v.x,v.y,v.z));
        return 1;
        #else
        if(!e||!std::isfinite(v.x)||!std::isfinite(v.y)||!std::isfinite(v.z))return 0;
        auto i=e->fallback_bodies.find(id);
        if(i==e->fallback_bodies.end()||i->second.is_static)return 0;
        i->second.velocity=v;
        return 1;
        #endif
    }
    int axolotl_engine_get_position(const axolotl_engine*e,uint32_t id,axolotl_vec3*p){
        #if defined(AXOLOTL_ENGINE_HAS_JOLT)
        if(!e||!p)return 0;
        auto i=e->bodies.find(id);
        if(i==e->bodies.end())return 0;
        auto v=e->physics.GetBodyInterface().GetPosition(i->second);
        *p={
            static_cast<float>(v.GetX()),static_cast<float>(v.GetY()),static_cast<float>(v.GetZ())
        }
        ;
        return 1;
        #else
        if(!e||!p)return 0;
        auto i=e->fallback_bodies.find(id);
        if(i==e->fallback_bodies.end())return 0;
        *p=i->second.position;
        return 1;
        #endif
    }
    uint32_t axolotl_engine_step(axolotl_engine*e,double dt){
        if(!e)return 0;
        uint32_t steps=axolotl_fixed_clock_advance(&e->clock,dt);
        #if defined(AXOLOTL_ENGINE_HAS_JOLT)
        for(uint32_t i=0;i<steps;++i)e->physics.Update(static_cast<float>(e->clock.fixed_delta),1,*e->temp_allocator,*e->job_system);
        #else
        const float h=static_cast<float>(e->clock.fixed_delta);
        const axolotl_vec3 gravity_step{e->gravity.x*h,e->gravity.y*h,e->gravity.z*h};
        for(uint32_t step=0;step<steps;++step){
            // Integrate dynamic bodies with direct scalar operations to keep the hot loop
            // allocation-free and easy for the compiler to vectorize.
            for(auto&entry:e->fallback_bodies){
                auto&body=entry.second;
                if(body.is_static)continue;
                body.velocity.x+=gravity_step.x;
                body.velocity.y+=gravity_step.y;
                body.velocity.z+=gravity_step.z;
                body.position.x+=body.velocity.x*h;
                body.position.y+=body.velocity.y*h;
                body.position.z+=body.velocity.z*h;
            }

            // Sweep-and-prune broad phase: sort body AABBs by their minimum X,
            // then stop scanning as soon as the next AABB starts beyond this one.
            // This avoids testing every pair in sparse scenes.
            auto&proxies=e->broadphase_proxies;
            proxies.clear();
            for(auto&entry:e->fallback_bodies){
                auto&body=entry.second;
                const auto p=body.position;
                const auto r=body.half_extent;
                proxies.push_back({&body,p.x-r.x,p.x+r.x,p.y-r.y,p.y+r.y,p.z-r.z,p.z+r.z});
            }
            std::sort(proxies.begin(),proxies.end(),[](const auto&a,const auto&b){
                return a.min_x<b.min_x;
            });

            for(size_t i=0;i<proxies.size();++i){
                auto&left=proxies[i];
                auto&x=*left.body;
                for(size_t j=i+1;j<proxies.size()&&proxies[j].min_x<=left.max_x;++j){
                    auto&right=proxies[j];
                    if(right.min_y>left.max_y||right.max_y<left.min_y||
                       right.min_z>left.max_z||right.max_z<left.min_z)continue;
                    auto&y=*right.body;
                    const float inv=x.inverse_mass+y.inverse_mass;
                    if(inv<=0.0f)continue;
                    const float dx=y.position.x-x.position.x;
                    const float dy=y.position.y-x.position.y;
                    const float dz=y.position.z-x.position.z;
                    const float px=x.half_extent.x+y.half_extent.x-std::abs(dx);
                    const float py=x.half_extent.y+y.half_extent.y-std::abs(dy);
                    const float pz=x.half_extent.z+y.half_extent.z-std::abs(dz);
                    if(px<=0.0f||py<=0.0f||pz<=0.0f)continue;

                    int axis=0;
                    float penetration=px;
                    if(py<penetration){axis=1;penetration=py;}
                    if(pz<penetration){axis=2;penetration=pz;}
                    const float sign=(axis==0?dx:(axis==1?dy:dz))>=0.0f?1.0f:-1.0f;
                    const float nx=axis==0?sign:0.0f;
                    const float ny=axis==1?sign:0.0f;
                    const float nz=axis==2?sign:0.0f;
                    const float correction=penetration*0.8f/inv;
                    const float cx=nx*correction,cy=ny*correction,cz=nz*correction;
                    x.position.x-=cx*x.inverse_mass;
                    x.position.y-=cy*x.inverse_mass;
                    x.position.z-=cz*x.inverse_mass;
                    y.position.x+=cx*y.inverse_mass;
                    y.position.y+=cy*y.inverse_mass;
                    y.position.z+=cz*y.inverse_mass;

                    const float relative=(y.velocity.x-x.velocity.x)*nx+
                                         (y.velocity.y-x.velocity.y)*ny+
                                         (y.velocity.z-x.velocity.z)*nz;
                    if(relative<0.0f){
                        const float impulse=-(1.05f*relative)/inv;
                        const float ix=nx*impulse,iy=ny*impulse,iz=nz*impulse;
                        x.velocity.x-=ix*x.inverse_mass;
                        x.velocity.y-=iy*x.inverse_mass;
                        x.velocity.z-=iz*x.inverse_mass;
                        y.velocity.x+=ix*y.inverse_mass;
                        y.velocity.y+=iy*y.inverse_mass;
                        y.velocity.z+=iz*y.inverse_mass;
                    }
                }
            }
        }
        #endif
        return steps;
    }
    int axolotl_engine_open_window(axolotl_engine*e,int w,int h,const char*title){
        #if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
        if(!e||w<=0||h<=0||e->window_open)return 0;
        SetConfigFlags(FLAG_MSAA_4X_HINT|FLAG_WINDOW_RESIZABLE);
        InitWindow(w,h,title&&*title?title:"Axolotl Game");
        e->window_open=IsWindowReady();
        return e->window_open?1:0;
        #else
        (void)e;
        (void)w;
        (void)h;
        (void)title;
        return 0;
        #endif
    }
    void axolotl_engine_set_camera(axolotl_engine*e,const axolotl_camera3d*c){
        #if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
        if(e&&c)e->camera=*c;
        #else
        (void)e;
        (void)c;
        #endif
    }
    int axolotl_engine_load_model(axolotl_engine*e,const char*path){
        #if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
        if(!e||!e->window_open||!path||!*path)return 0;
        Model m=LoadModel(path);
        if(!IsModelValid(m))return 0;
        int id=e->next_model_id++;
        e->models.emplace(id,m);
        return id;
        #else
        (void)e;
        (void)path;
        return 0;
        #endif
    }
    void axolotl_engine_begin_frame(axolotl_engine*e){
        #if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
        if(!e||!e->window_open)return;
        BeginDrawing();
        ClearBackground(RAYWHITE);
        Camera3D c{
        }
        ;
        c.position={
            e->camera.position.x,e->camera.position.y,e->camera.position.z
        }
        ;
        c.target={
            e->camera.target.x,e->camera.target.y,e->camera.target.z
        }
        ;
        c.up={
            e->camera.up.x,e->camera.up.y,e->camera.up.z
        }
        ;
        c.fovy=e->camera.vertical_fov_degrees;
        c.projection=e->camera.orthographic?CAMERA_ORTHOGRAPHIC:CAMERA_PERSPECTIVE;
        BeginMode3D(c);
        #else
        (void)e;
        #endif
    }
    void axolotl_engine_draw_model(axolotl_engine*e,int id,axolotl_vec3 p,axolotl_vec3 axis,float angle,float scale){
        #if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
        if(!e||!e->window_open)return;
        auto i=e->models.find(id);
        if(i==e->models.end())return;
        DrawModelEx(i->second,{
            p.x,p.y,p.z
        }
        ,{
            axis.x,axis.y,axis.z
        }
        ,angle,{
            scale,scale,scale
        }
        ,WHITE);
        #else
        (void)e;
        (void)id;
        (void)p;
        (void)axis;
        (void)angle;
        (void)scale;
        #endif
    }
    void axolotl_engine_end_frame(axolotl_engine*e){
        #if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
        if(e&&e->window_open){
            EndMode3D();
            EndDrawing();
        }
        #else
        (void)e;
        #endif
    }
    void axolotl_engine_close_window(axolotl_engine*e){
        #if defined(AXOLOTL_ENGINE_HAS_RAYLIB)
        if(e&&e->window_open){
            CloseWindow();
            e->window_open=false;
        }
        #else
        (void)e;
        #endif
    }
}
